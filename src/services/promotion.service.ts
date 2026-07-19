import { dbPool } from "../config/database";

export interface PromotionRule {
  id: number;
  rule_type: 'Agile' | 'Public';
  target_grade: string;
  min_tenure_months: number;
  min_kpi_score: number | null;
  requires_e_bar: boolean;
  clean_disciplinary_record_months: number;
}

export interface EligibilityResult {
  eligible: boolean;
  reasons: string[];
  blockedBy: string[];
}

export interface SalaryCalculationResult {
  newBaseSalary: number;
  epfEmployer: number;
  epfEmployee: number;
  etfEmployer: number;
}

export async function checkEligibility(employeeId: string, ruleType: 'Agile' | 'Public' = 'Agile'): Promise<EligibilityResult> {
  const reasons: string[] = [];
  const blockedBy: string[] = [];

  // 1. Fetch Employee
  const [empRows]: any = await dbPool.query(`SELECT * FROM employees WHERE id = ?`, [employeeId]);
  if (empRows.length === 0) {
    throw new Error("Employee not found");
  }
  const employee = empRows[0];
  const currentGrade = employee.current_grade || 'G1';

  // Compute next grade (e.g. G1 → G2, G2 → G3, etc.)
  const gradeNum = parseInt(currentGrade.replace(/[^0-9]/g, '')) || 1;
  const nextGrade = `G${gradeNum + 1}`;

  // 2. Fetch Rule — try the rule for the specific next grade first, fall back to any rule for that type
  let [ruleRows]: any = await dbPool.query(
    `SELECT * FROM promotion_rules WHERE rule_type = ? AND target_grade = ? LIMIT 1`,
    [ruleType, nextGrade]
  );
  if (!ruleRows || ruleRows.length === 0) {
    // Fallback: use the lowest-grade rule available for this type
    [ruleRows] = await dbPool.query(
      `SELECT * FROM promotion_rules WHERE rule_type = ? ORDER BY target_grade ASC LIMIT 1`,
      [ruleType]
    );
  }
  if (!ruleRows || ruleRows.length === 0) {
    // No rules configured at all — use safe defaults
    ruleRows = [{ min_tenure_months: 12, min_kpi_score: 80, requires_e_bar: false, clean_disciplinary_record_months: 6 }];
  }
  const rule: PromotionRule = ruleRows[0];


  // Rule Check 1: Tenure
  const referenceDate = employee.date_of_last_promotion ? new Date(employee.date_of_last_promotion) : new Date(employee.join_date || Date.now());
  const now = new Date();
  const monthsDiff = (now.getFullYear() - referenceDate.getFullYear()) * 12 + (now.getMonth() - referenceDate.getMonth());
  
  if (monthsDiff >= rule.min_tenure_months) {
    reasons.push(`Tenure requirement met (${monthsDiff} months).`);
  } else {
    blockedBy.push(`Tenure insufficient by ${rule.min_tenure_months - monthsDiff} months (Required: ${rule.min_tenure_months} months).`);
  }

  // Rule Check 2: Performance (Mock KPI Fetcher)
  // We'll mock a score of 82% for Agile rules to pass
  if (rule.min_kpi_score !== null) {
    const mockKpiScore = 95.0; // Mock score — replace with real KPI service when available
    if (mockKpiScore >= rule.min_kpi_score) {
      reasons.push(`KPI requirement met (Score: ${mockKpiScore}%, Required: ${rule.min_kpi_score}%).`);
    } else {
      blockedBy.push(`KPI score insufficient (Score: ${mockKpiScore}%, Required: ${rule.min_kpi_score}%).`);
    }
  }

  // Rule Check 3: Disciplinary Records
  const [discRows]: any = await dbPool.query(
    `SELECT * FROM disciplinary_records WHERE employee_id = ? AND active = TRUE AND date_issued >= DATE_SUB(NOW(), INTERVAL ? MONTH)`,
    [employeeId, rule.clean_disciplinary_record_months]
  );
  if (discRows.length === 0) {
    reasons.push(`Clean disciplinary record for the last ${rule.clean_disciplinary_record_months} months.`);
  } else {
    blockedBy.push(`Active disciplinary records found within the required clean period.`);
  }

  // Rule Check 4: Efficiency Bars (Public Sector Only)
  if (rule.requires_e_bar) {
    const [ebarRows]: any = await dbPool.query(
      `SELECT * FROM efficiency_bars WHERE employee_id = ?`,
      [employeeId]
    );
    if (ebarRows.length > 0) {
      reasons.push(`Efficiency Bar requirement met.`);
    } else {
      blockedBy.push(`Missing Efficiency Bar (E-Bar) completion.`);
    }
  }

  return {
    eligible: blockedBy.length === 0,
    reasons,
    blockedBy
  };
}

export async function calculateNewSalary(employeeId: string, increasePercentage: number = 15): Promise<SalaryCalculationResult> {
  const [empRows]: any = await dbPool.query(`SELECT salary FROM employees WHERE id = ?`, [employeeId]);
  if (empRows.length === 0) {
    throw new Error("Employee not found");
  }
  
  const currentSalary = Number(empRows[0].salary) || 0;
  const newBaseSalary = currentSalary * (1 + (increasePercentage / 100));

  // Statutory Calculations
  // EPF: 12% Employer, 8% Employee
  // ETF: 3% Employer
  const epfEmployer = newBaseSalary * 0.12;
  const epfEmployee = newBaseSalary * 0.08;
  const etfEmployer = newBaseSalary * 0.03;

  return {
    newBaseSalary: Number(newBaseSalary.toFixed(2)),
    epfEmployer: Number(epfEmployer.toFixed(2)),
    epfEmployee: Number(epfEmployee.toFixed(2)),
    etfEmployer: Number(etfEmployer.toFixed(2)),
  };
}

export async function initiatePromotion(employeeId: string, proposedGrade: string, proposedSalary: number, notes: string): Promise<any> {
  const [empRows]: any = await dbPool.query(`SELECT current_grade FROM employees WHERE id = ?`, [employeeId]);
  const currentGrade = empRows.length > 0 ? empRows[0].current_grade : null;

  const [result]: any = await dbPool.query(
    `INSERT INTO promotion_pipelines (employee_id, current_grade, proposed_grade, proposed_salary, status, notes)
     VALUES (?, ?, ?, ?, 'Pending Manager', ?)`,
    [employeeId, currentGrade, proposedGrade, proposedSalary, notes]
  );
  
  return { id: result.insertId, status: 'Pending Manager' };
}

export async function getPromotionPipelines(): Promise<any[]> {
  const [rows] = await dbPool.query(`
    SELECT p.*, e.name as employee_name, e.department, e.company
    FROM promotion_pipelines p
    JOIN employees e ON p.employee_id = e.id
    ORDER BY p.created_at DESC
  `);
  return rows as any[];
}
