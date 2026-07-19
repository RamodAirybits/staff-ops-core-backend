import { dbPool } from "../config/database";

export interface RepaymentInstallment {
  id?: number;
  plan_id: string;
  month_key: string;
  status?: string;
  amount?: number;
}

export async function getAllRepaymentInstallments() {
  const [rows] = await dbPool.query("SELECT * FROM repayment_installments ORDER BY month_key DESC");
  return rows;
}

export async function getRepaymentInstallmentById(id: number) {
  const [rows] = await dbPool.query("SELECT * FROM repayment_installments WHERE id = ?", [id]);
  const installments = rows as any[];
  return installments.length > 0 ? installments[0] : null;
}

export async function getRepaymentInstallmentsByPlan(plan_id: string) {
  const [rows] = await dbPool.query("SELECT * FROM repayment_installments WHERE plan_id = ? ORDER BY month_key ASC", [plan_id]);
  return rows;
}

export async function createRepaymentInstallment(installment: RepaymentInstallment) {
  const { plan_id, month_key, status, amount } = installment;
  const [result] = await dbPool.query(
    "INSERT INTO repayment_installments (plan_id, month_key, status, amount) VALUES (?, ?, ?, ?)",
    [plan_id, month_key, status || 'Pending', amount || 0]
  );
  return { id: (result as any).insertId, ...installment };
}

export async function updateRepaymentInstallment(id: number, installment: Partial<RepaymentInstallment>) {
  // If amount is provided, we update it; otherwise we just update status
  const updates: string[] = [];
  const params: any[] = [];
  
  if (installment.status !== undefined) {
    updates.push("status = ?");
    params.push(installment.status);
  }
  
  if (installment.amount !== undefined) {
    updates.push("amount = ?");
    params.push(installment.amount);
  }
  
  if (updates.length > 0) {
    params.push(id);
    await dbPool.query(
      `UPDATE repayment_installments SET ${updates.join(", ")} WHERE id = ?`,
      params
    );
  }
  
  return { id, ...installment };
}

export async function deleteRepaymentInstallment(id: number) {
  await dbPool.query("DELETE FROM repayment_installments WHERE id = ?", [id]);
  return { id };
}
