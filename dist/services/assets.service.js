"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getAllAssets = getAllAssets;
exports.getAssetById = getAssetById;
exports.createAsset = createAsset;
exports.updateAsset = updateAsset;
exports.deleteAsset = deleteAsset;
const database_1 = require("../config/database");
async function getAllAssets() {
    const [rows] = await database_1.dbPool.query(`SELECT a.*, e.name AS employee_name 
     FROM assets a 
     LEFT JOIN employees e ON a.employee_id = e.id 
     ORDER BY a.id DESC`);
    return rows;
}
async function getAssetById(id) {
    const [rows] = await database_1.dbPool.query(`SELECT a.*, e.name AS employee_name 
     FROM assets a 
     LEFT JOIN employees e ON a.employee_id = e.id 
     WHERE a.id = ?`, [id]);
    const assets = rows;
    return assets.length > 0 ? assets[0] : null;
}
async function createAsset(asset) {
    const { name, category, value, assigned_type, employee_id, department, status } = asset;
    const [result] = await database_1.dbPool.query(`INSERT INTO assets (name, category, value, assigned_type, employee_id, department, status) 
     VALUES (?, ?, ?, ?, ?, ?, ?)`, [
        name,
        category,
        value || 0,
        assigned_type || "unassigned",
        assigned_type === "employee" ? employee_id : null,
        assigned_type === "department" ? department : null,
        status || "available",
    ]);
    const insertId = result.insertId;
    return { id: insertId, ...asset };
}
async function updateAsset(id, asset) {
    const { name, category, value, assigned_type, employee_id, department, status } = asset;
    await database_1.dbPool.query(`UPDATE assets 
     SET name = ?, category = ?, value = ?, assigned_type = ?, employee_id = ?, department = ?, status = ? 
     WHERE id = ?`, [
        name,
        category,
        value,
        assigned_type,
        assigned_type === "employee" ? employee_id : null,
        assigned_type === "department" ? department : null,
        status,
        id,
    ]);
    return { id, ...asset };
}
async function deleteAsset(id) {
    await database_1.dbPool.query("DELETE FROM assets WHERE id = ?", [id]);
    return { id };
}
