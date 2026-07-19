import { dbPool } from "../config/database";

export interface RepaymentPlan {
  id: string;
  type: string;
  employee_id: string;
  amount: number;
  start_month_key: string;
  duration_months: number;
  status?: string;
  finished_at_month_key?: string;
  created_at?: string;
}

export async function getAllRepaymentPlans() {
  const [rows] = await dbPool.query("SELECT * FROM repayment_plans ORDER BY created_at DESC");
  return rows;
}

export async function getRepaymentPlanById(id: string) {
  const [rows] = await dbPool.query("SELECT * FROM repayment_plans WHERE id = ?", [id]);
  const plans = rows as any[];
  return plans.length > 0 ? plans[0] : null;
}

export async function getRepaymentPlansByEmployee(employee_id: string) {
  const [rows] = await dbPool.query("SELECT * FROM repayment_plans WHERE employee_id = ? ORDER BY created_at DESC", [employee_id]);
  return rows;
}

export async function createRepaymentPlan(plan: RepaymentPlan) {
  const { id, type, employee_id, amount, start_month_key, duration_months, status, finished_at_month_key } = plan;
  await dbPool.query(
    "INSERT INTO repayment_plans (id, type, employee_id, amount, start_month_key, duration_months, status, finished_at_month_key) VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
    [id, type, employee_id, amount, start_month_key, duration_months, status || 'InProgress', finished_at_month_key || null]
  );
  return { ...plan };
}

export async function updateRepaymentPlan(id: string, plan: Partial<RepaymentPlan>) {
  const { type, amount, start_month_key, duration_months, status, finished_at_month_key } = plan;
  await dbPool.query(
    "UPDATE repayment_plans SET type = COALESCE(?, type), amount = COALESCE(?, amount), start_month_key = COALESCE(?, start_month_key), duration_months = COALESCE(?, duration_months), status = COALESCE(?, status), finished_at_month_key = COALESCE(?, finished_at_month_key) WHERE id = ?",
    [type, amount, start_month_key, duration_months, status, finished_at_month_key, id]
  );
  return { id, ...plan };
}

export async function deleteRepaymentPlan(id: string) {
  await dbPool.query("DELETE FROM repayment_plans WHERE id = ?", [id]);
  return { id };
}
