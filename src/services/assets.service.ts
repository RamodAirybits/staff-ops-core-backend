import { dbPool } from "../config/database";

export interface Asset {
  id?: number;
  asset_id?: string | null;
  serial_no?: string | null;
  name: string;
  category: string;
  value: number;
  assigned_type: "employee" | "department" | "unassigned";
  employee_id?: string | null;
  department?: string | null;
  status: "in-use" | "available";
  created_at?: string;
  employee_name?: string | null;
}

export async function getAllAssets() {
  const [rows] = await dbPool.query(
    `SELECT a.*, e.name AS employee_name 
     FROM assets a 
     LEFT JOIN employees e ON a.employee_id = e.id 
     ORDER BY a.id DESC`
  );
  return rows;
}

export async function getAssetById(id: number) {
  const [rows] = await dbPool.query(
    `SELECT a.*, e.name AS employee_name 
     FROM assets a 
     LEFT JOIN employees e ON a.employee_id = e.id 
     WHERE a.id = ?`,
    [id]
  );
  const assets = rows as any[];
  return assets.length > 0 ? assets[0] : null;
}

export async function createAsset(asset: Partial<Asset> & { asset_prefix?: string }) {
  const { name, category, value, assigned_type, employee_id, department, status, asset_prefix, serial_no } = asset;
  
  let finalAssetId = null;
  if (asset_prefix) {
    const prefix = asset_prefix.toUpperCase().trim() + "-";
    const [rows]: any = await dbPool.query(
      `SELECT asset_id FROM assets WHERE asset_id LIKE ? ORDER BY asset_id DESC LIMIT 1`,
      [prefix + "%"]
    );
    
    let nextNum = 1;
    if (rows.length > 0 && rows[0].asset_id) {
      const lastId = rows[0].asset_id;
      const numPart = lastId.substring(prefix.length);
      const parsedNum = parseInt(numPart, 10);
      if (!isNaN(parsedNum)) {
        nextNum = parsedNum + 1;
      }
    }
    finalAssetId = prefix + String(nextNum).padStart(5, "0");
  }

  const [result] = await dbPool.query(
    `INSERT INTO assets (asset_id, serial_no, name, category, value, assigned_type, employee_id, department, status) 
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      finalAssetId,
      serial_no || null,
      name,
      category,
      value || 0,
      assigned_type || "unassigned",
      assigned_type === "employee" ? employee_id : null,
      assigned_type === "department" ? department : null,
      status || "available",
    ]
  );
  
  const insertId = (result as any).insertId;
  return { id: insertId, asset_id: finalAssetId, ...asset };
}

export async function updateAsset(id: number, asset: Partial<Asset>) {
  const { name, category, value, assigned_type, employee_id, department, status, serial_no } = asset;

  await dbPool.query(
    `UPDATE assets 
     SET name = ?, category = ?, value = ?, assigned_type = ?, employee_id = ?, department = ?, status = ?, serial_no = ? 
     WHERE id = ?`,
    [
      name,
      category,
      value,
      assigned_type,
      assigned_type === "employee" ? employee_id : null,
      assigned_type === "department" ? department : null,
      status,
      serial_no || null,
      id,
    ]
  );
  return { id, ...asset };
}

export async function deleteAsset(id: number) {
  await dbPool.query("DELETE FROM assets WHERE id = ?", [id]);
  return { id };
}
