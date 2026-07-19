import { dbPool } from "../config/database";

export interface GatePass {
  id?: number;
  gate_pass_no: string;
  company_name: string;
  employee_id: string;
  vehicle_no?: string;
  gate_pass_date: string;
  time_out: string;
  time_in?: string;
  reason: string;
  created_at?: string;
}

export async function getAllGatePasses() {
  const [rows] = await dbPool.query(`
    SELECT gp.*, e.name AS employee_name
    FROM gate_passes gp
    JOIN employees e ON gp.employee_id = e.id
    ORDER BY gp.id DESC
  `);
  return rows;
}

export async function createGatePass(pass: Partial<GatePass>) {
  const { company_name, employee_id, vehicle_no, gate_pass_date, time_out, time_in, reason } = pass;
  
  // Auto-generate gate_pass_no sequentially
  const [maxRow] = await dbPool.query("SELECT MAX(CAST(SUBSTRING(gate_pass_no, 4) AS UNSIGNED)) as maxVal FROM gate_passes WHERE gate_pass_no LIKE 'GP-%'");
  const maxVal = (maxRow as any[])[0]?.maxVal;
  const nextVal = maxVal ? maxVal + 1 : 2801;
  const gate_pass_no = `GP-${nextVal}`;

  const [result] = await dbPool.query(
    `INSERT INTO gate_passes (gate_pass_no, company_name, employee_id, vehicle_no, gate_pass_date, time_out, time_in, reason) 
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    [gate_pass_no, company_name, employee_id, vehicle_no, gate_pass_date, time_out, time_in || null, reason]
  );
  return { id: (result as any).insertId, gate_pass_no, ...pass };
}

export async function updateGatePass(id: number, pass: Partial<GatePass>) {
  const { company_name, employee_id, vehicle_no, gate_pass_date, time_out, time_in, reason } = pass;
  await dbPool.query(
    `UPDATE gate_passes SET 
      company_name = COALESCE(?, company_name),
      employee_id = COALESCE(?, employee_id),
      vehicle_no = COALESCE(?, vehicle_no),
      gate_pass_date = COALESCE(?, gate_pass_date),
      time_out = COALESCE(?, time_out),
      time_in = COALESCE(?, time_in),
      reason = COALESCE(?, reason)
     WHERE id = ?`,
    [company_name, employee_id, vehicle_no, gate_pass_date, time_out, time_in, reason, id]
  );
  return { id, ...pass };
}

export async function deleteGatePass(id: number) {
  await dbPool.query("DELETE FROM gate_passes WHERE id = ?", [id]);
  return { id };
}
