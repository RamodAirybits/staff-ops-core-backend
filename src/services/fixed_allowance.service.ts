import { dbPool } from "../config/database";

export interface FixedAllowance {
  employee_id: string;
  allowance01?: number;
  allowance01_type?: string;
  allowance02?: number;
  allowance02_type?: string;
  allowance03?: number;
  allowance03_type?: string;
}

export async function getAllFixedAllowances() {
  const [rows] = await dbPool.query("SELECT * FROM fixed_allowances");
  return rows;
}

export async function getFixedAllowanceById(employee_id: string) {
  const [rows] = await dbPool.query("SELECT * FROM fixed_allowances WHERE employee_id = ?", [employee_id]);
  const allowances = rows as any[];
  return allowances.length > 0 ? allowances[0] : null;
}

export async function createFixedAllowance(allowance: FixedAllowance) {
  const { employee_id, allowance01, allowance01_type, allowance02, allowance02_type, allowance03, allowance03_type } = allowance;
  await dbPool.query(
    "INSERT INTO fixed_allowances (employee_id, allowance01, allowance01_type, allowance02, allowance02_type, allowance03, allowance03_type) VALUES (?, ?, ?, ?, ?, ?, ?)",
    [employee_id, allowance01 || 0, allowance01_type || null, allowance02 || 0, allowance02_type || null, allowance03 || 0, allowance03_type || null]
  );
  return { ...allowance };
}

export async function updateFixedAllowance(employee_id: string, allowance: Partial<FixedAllowance>) {
  const { allowance01, allowance01_type, allowance02, allowance02_type, allowance03, allowance03_type } = allowance;
  await dbPool.query(
    "UPDATE fixed_allowances SET allowance01 = ?, allowance01_type = ?, allowance02 = ?, allowance02_type = ?, allowance03 = ?, allowance03_type = ? WHERE employee_id = ?",
    [allowance01, allowance01_type, allowance02, allowance02_type, allowance03, allowance03_type, employee_id]
  );
  return { employee_id, ...allowance };
}

export async function deleteFixedAllowance(employee_id: string) {
  await dbPool.query("DELETE FROM fixed_allowances WHERE employee_id = ?", [employee_id]);
  return { employee_id };
}
