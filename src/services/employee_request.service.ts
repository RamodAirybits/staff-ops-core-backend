import { dbPool } from "../config/database";

export interface EmployeeRequest {
  id: string;
  type: string;
  employee_id: string;
  amount: number;
  reason?: string;
  repayment_months?: number;
  repayment_start_month_key?: string;
  date_requested?: string;
  date_time?: string;
  status?: string;
}

export async function getAllEmployeeRequests() {
  const [rows] = await dbPool.query("SELECT * FROM employee_requests ORDER BY date_time DESC");
  return rows;
}

export async function getEmployeeRequestById(id: string) {
  const [rows] = await dbPool.query("SELECT * FROM employee_requests WHERE id = ?", [id]);
  const requests = rows as any[];
  return requests.length > 0 ? requests[0] : null;
}

export async function getEmployeeRequestsByEmployee(employee_id: string) {
  const [rows] = await dbPool.query("SELECT * FROM employee_requests WHERE employee_id = ? ORDER BY date_time DESC", [employee_id]);
  return rows;
}

export async function createEmployeeRequest(request: EmployeeRequest) {
  const { id, type, employee_id, amount, reason, repayment_months, repayment_start_month_key, date_requested, date_time, status } = request;
  await dbPool.query(
    "INSERT INTO employee_requests (id, type, employee_id, amount, reason, repayment_months, repayment_start_month_key, date_requested, date_time, status) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
    [id, type, employee_id, amount, reason || null, repayment_months || 1, repayment_start_month_key || null, date_requested || null, date_time || new Date(), status || 'Pending']
  );
  return { ...request };
}

export async function updateEmployeeRequest(id: string, request: Partial<EmployeeRequest>) {
  const { type, amount, reason, repayment_months, repayment_start_month_key, date_requested, status } = request;
  await dbPool.query(
    "UPDATE employee_requests SET type = COALESCE(?, type), amount = COALESCE(?, amount), reason = COALESCE(?, reason), repayment_months = COALESCE(?, repayment_months), repayment_start_month_key = COALESCE(?, repayment_start_month_key), date_requested = COALESCE(?, date_requested), status = COALESCE(?, status) WHERE id = ?",
    [type, amount, reason, repayment_months, repayment_start_month_key, date_requested, status, id]
  );
  return getEmployeeRequestById(id);
}

export async function deleteEmployeeRequest(id: string) {
  await dbPool.query("DELETE FROM employee_requests WHERE id = ?", [id]);
  return { id };
}
