import { dbPool } from "../config/database";

export interface OTRecord {
  id?: number;
  employee_id: string;
  month_key: string;
  amount?: number;
}

export async function getAllOTRecords() {
  const [rows] = await dbPool.query("SELECT * FROM ot_records ORDER BY month_key DESC");
  return rows;
}

export async function getOTRecordById(id: number) {
  const [rows] = await dbPool.query("SELECT * FROM ot_records WHERE id = ?", [id]);
  const records = rows as any[];
  return records.length > 0 ? records[0] : null;
}

export async function getOTRecordsByEmployee(employee_id: string) {
  const [rows] = await dbPool.query("SELECT * FROM ot_records WHERE employee_id = ? ORDER BY month_key DESC", [employee_id]);
  return rows;
}

export async function createOTRecord(record: OTRecord) {
  const { employee_id, month_key, amount } = record;
  const [result] = await dbPool.query(
    "INSERT INTO ot_records (employee_id, month_key, amount) VALUES (?, ?, ?)",
    [employee_id, month_key, amount || 0]
  );
  return { id: (result as any).insertId, ...record };
}

export async function updateOTRecord(id: number, record: Partial<OTRecord>) {
  const { amount } = record;
  await dbPool.query(
    "UPDATE ot_records SET amount = ? WHERE id = ?",
    [amount, id]
  );
  return { id, ...record };
}

export async function deleteOTRecord(id: number) {
  await dbPool.query("DELETE FROM ot_records WHERE id = ?", [id]);
  return { id };
}
