import { dbPool } from "../config/database";

export interface VariableAllowance {
  id?: number;
  employee_id: string;
  month_key: string;
  target_achievement?: number;
  sales_commission?: number;
  other_allowance?: number;
}

export async function getAllVariableAllowances() {
  const [rows] = await dbPool.query("SELECT * FROM variable_allowances ORDER BY month_key DESC");
  return rows;
}

export async function getVariableAllowanceById(id: number) {
  const [rows] = await dbPool.query("SELECT * FROM variable_allowances WHERE id = ?", [id]);
  const allowances = rows as any[];
  return allowances.length > 0 ? allowances[0] : null;
}

export async function getVariableAllowancesByEmployee(employee_id: string) {
  const [rows] = await dbPool.query("SELECT * FROM variable_allowances WHERE employee_id = ? ORDER BY month_key DESC", [employee_id]);
  return rows;
}

export async function createVariableAllowance(allowance: VariableAllowance) {
  const { employee_id, month_key, target_achievement, sales_commission, other_allowance } = allowance;
  const [result] = await dbPool.query(
    "INSERT INTO variable_allowances (employee_id, month_key, target_achievement, sales_commission, other_allowance) VALUES (?, ?, ?, ?, ?)",
    [employee_id, month_key, target_achievement || 0, sales_commission || 0, other_allowance || 0]
  );
  return { id: (result as any).insertId, ...allowance };
}

export async function updateVariableAllowance(id: number, allowance: Partial<VariableAllowance>) {
  const { target_achievement, sales_commission, other_allowance } = allowance;
  await dbPool.query(
    "UPDATE variable_allowances SET target_achievement = ?, sales_commission = ?, other_allowance = ? WHERE id = ?",
    [target_achievement, sales_commission, other_allowance, id]
  );
  return { id, ...allowance };
}

export async function deleteVariableAllowance(id: number) {
  await dbPool.query("DELETE FROM variable_allowances WHERE id = ?", [id]);
  return { id };
}
