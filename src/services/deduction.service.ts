import { dbPool } from "../config/database";

export interface Deduction {
  id?: number;
  employee_id: string;
  month_key: string;
  epf8?: number;
  welfare?: number;
  festival_advance?: number;
  office_loan?: number;
  salary_advance?: number;
  no_pay_amount?: number;
  late_minutes?: number;
  late_deduction?: number;
  waive_late?: number;
}

export async function getAllDeductions() {
  const [rows] = await dbPool.query("SELECT * FROM deductions ORDER BY month_key DESC");
  return rows;
}

export async function getDeductionById(id: number) {
  const [rows] = await dbPool.query("SELECT * FROM deductions WHERE id = ?", [id]);
  const deductions = rows as any[];
  return deductions.length > 0 ? deductions[0] : null;
}

export async function getDeductionsByEmployee(employee_id: string) {
  const [rows] = await dbPool.query("SELECT * FROM deductions WHERE employee_id = ? ORDER BY month_key DESC", [employee_id]);
  return rows;
}

export async function createDeduction(deduction: Deduction) {
  const {
    employee_id, month_key, epf8, welfare,
    festival_advance, office_loan, salary_advance,
    no_pay_amount, late_minutes, late_deduction, waive_late,
  } = deduction;
  const [result] = await dbPool.query(
    `INSERT INTO deductions
      (employee_id, month_key, epf8, welfare, festival_advance, office_loan, salary_advance, no_pay_amount, late_minutes, late_deduction, waive_late)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      employee_id, month_key,
      epf8 ?? 0,
      welfare ?? 500,
      festival_advance ?? 0,
      office_loan ?? 0,
      salary_advance ?? 0,
      no_pay_amount ?? 0,
      late_minutes ?? 0,
      late_deduction ?? 0,
      waive_late ? 1 : 0,
    ]
  );
  return { id: (result as any).insertId, ...deduction };
}

export async function updateDeduction(id: number, deduction: Partial<Deduction>) {
  const {
    epf8, welfare, festival_advance, office_loan, salary_advance,
    no_pay_amount, late_minutes, late_deduction, waive_late,
  } = deduction;
  await dbPool.query(
    `UPDATE deductions
     SET epf8 = ?, welfare = ?, festival_advance = ?, office_loan = ?, salary_advance = ?,
         no_pay_amount = ?, late_minutes = ?, late_deduction = ?, waive_late = ?
     WHERE id = ?`,
    [
      epf8 ?? 0, 
      welfare ?? 500, 
      festival_advance ?? 0, 
      office_loan ?? 0, 
      salary_advance ?? 0,
      no_pay_amount ?? 0,
      late_minutes ?? 0,
      late_deduction ?? 0,
      waive_late ? 1 : 0,
      id,
    ]
  );
  return { id, ...deduction };
}

export async function deleteDeduction(id: number) {
  await dbPool.query("DELETE FROM deductions WHERE id = ?", [id]);
  return { id };
}

/** Toggle waive_late for a specific employee + month. Creates the record if it doesn't exist. */
export async function toggleWaiveLate(employee_id: string, month_key: string, waive: boolean, late_minutes?: number, late_deduction?: number) {
  // Try UPDATE first (most common case)
  const [updateResult]: any = await dbPool.query(
    `UPDATE deductions SET waive_late = ?, late_deduction = ? WHERE employee_id = ? AND month_key = ?`,
    [waive ? 1 : 0, waive ? 0 : (late_deduction ?? 0), employee_id, month_key]
  );
  
  if (updateResult.affectedRows === 0) {
    // No existing record — create one
    await dbPool.query(
      `INSERT INTO deductions (employee_id, month_key, epf8, welfare, festival_advance, office_loan, salary_advance, no_pay_amount, late_minutes, late_deduction, waive_late)
       VALUES (?, ?, 0, 500, 0, 0, 0, 0, ?, ?, ?)`,
      [employee_id, month_key, late_minutes ?? 0, waive ? 0 : (late_deduction ?? 0), waive ? 1 : 0]
    );
  }
  
  // Return the updated record
  const [rows] = await dbPool.query("SELECT * FROM deductions WHERE employee_id = ? AND month_key = ?", [employee_id, month_key]);
  return (rows as any[])[0] || null;
}

/** Waive late deduction for ALL employees in a given month */
export async function bulkWaiveAllLate(month_key: string) {
  // Get all active employees (assuming employee view handles tenant scope)
  const [employees]: any = await dbPool.query("SELECT id FROM employees");
  
  let count = 0;
  for (const emp of employees) {
    const empId = emp.id;
    const [updateResult]: any = await dbPool.query(
      `UPDATE deductions SET waive_late = 1, late_deduction = 0 WHERE employee_id = ? AND month_key = ?`,
      [empId, month_key]
    );
    
    if (updateResult.affectedRows === 0) {
      await dbPool.query(
        `INSERT INTO deductions (employee_id, month_key, epf8, welfare, festival_advance, office_loan, salary_advance, no_pay_amount, late_minutes, late_deduction, waive_late)
         VALUES (?, ?, 0, 500, 0, 0, 0, 0, 0, 0, 1)`,
        [empId, month_key]
      );
    }
    count++;
  }

  return { month_key, waived: true, count };
}
