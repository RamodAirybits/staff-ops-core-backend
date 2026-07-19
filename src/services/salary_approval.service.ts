import { dbPool } from "../config/database";

export interface SalaryApproval {
  id: string;
  employee_id: string;
  company?: string;
  total_salary?: number;
  total_allowance?: number;
  total_deduction?: number;
  nett_salary?: number;
  ot_amount?: number;
  pay_period?: string;
  date?: string;
  status?: string;
  fixed_allowance?: number;
  target_achievement?: number;
  sales_commission?: number;
  variable_other?: number;
  epf8?: number;
  welfare?: number;
  festival_advance?: number;
  office_loan?: number;
  salary_advance?: number;
  gross_salary?: number;
}

const ALLOWED_COLUMNS = [
  'id',
  'employee_id',
  'company',
  'total_salary',
  'total_allowance',
  'total_deduction',
  'nett_salary',
  'ot_amount',
  'pay_period',
  'date',
  'status',
  'fixed_allowance',
  'target_achievement',
  'sales_commission',
  'variable_other',
  'epf8',
  'welfare',
  'festival_advance',
  'office_loan',
  'salary_advance',
  'gross_salary',
  'no_pay_amount'
];

function sanitizeApproval(approval: any): any {
  const sanitized: any = {};
  for (const col of ALLOWED_COLUMNS) {
    if (col in approval) {
      sanitized[col] = approval[col];
    }
  }
  return sanitized;
}

export async function getAllSalaryApprovals() {
  const [rows] = await dbPool.query(`
    SELECT sa.*, e.name AS employee_name, e.department, e.role 
    FROM salary_approvals sa
    LEFT JOIN employees e ON sa.employee_id = e.id
    ORDER BY sa.date DESC
  `);
  return rows;
}

export async function getSalaryApprovalById(id: string) {
  const [rows] = await dbPool.query(`
    SELECT sa.*, e.name AS employee_name, e.department, e.role 
    FROM salary_approvals sa
    LEFT JOIN employees e ON sa.employee_id = e.id
    WHERE sa.id = ?
  `, [id]);
  const approvals = rows as any[];
  return approvals.length > 0 ? approvals[0] : null;
}

export async function getSalaryApprovalsByEmployee(employee_id: string) {
  const [rows] = await dbPool.query(`
    SELECT sa.*, e.name AS employee_name, e.department, e.role 
    FROM salary_approvals sa
    LEFT JOIN employees e ON sa.employee_id = e.id
    WHERE sa.employee_id = ? 
    ORDER BY sa.date DESC
  `, [employee_id]);
  return rows;
}

export async function createSalaryApproval(approval: SalaryApproval) {
  const sanitized = sanitizeApproval(approval);
  const fields = Object.keys(sanitized);
  const placeholders = fields.map(() => '?').join(', ');
  const values = Object.values(sanitized);

  // Build the ON DUPLICATE KEY UPDATE clause to overwrite all fields except id
  const updateFields = fields.filter(f => f !== 'id');
  const updateClause = updateFields.map(f => `${f} = VALUES(${f})`).join(', ');

  await dbPool.query(
    `INSERT INTO salary_approvals (${fields.join(', ')}) VALUES (${placeholders})
     ON DUPLICATE KEY UPDATE ${updateClause}`,
    values
  );
  return { ...approval };
}

export async function updateSalaryApproval(id: string, approval: Partial<SalaryApproval>) {
  const sanitized = sanitizeApproval(approval);
  const fields = Object.keys(sanitized);
  if (fields.length === 0) return { id, ...approval };

  const setClause = fields.map(field => `${field} = ?`).join(', ');
  const values = [...Object.values(sanitized), id];

  await dbPool.query(
    `UPDATE salary_approvals SET ${setClause} WHERE id = ?`,
    values
  );
  return { id, ...approval };
}

export async function deleteSalaryApproval(id: string) {
  await dbPool.query("DELETE FROM salary_approvals WHERE id = ?", [id]);
  return { sa_id: id };
}
