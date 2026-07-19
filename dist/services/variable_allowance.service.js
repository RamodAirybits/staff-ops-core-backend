"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getAllVariableAllowances = getAllVariableAllowances;
exports.getVariableAllowanceById = getVariableAllowanceById;
exports.getVariableAllowancesByEmployee = getVariableAllowancesByEmployee;
exports.createVariableAllowance = createVariableAllowance;
exports.updateVariableAllowance = updateVariableAllowance;
exports.deleteVariableAllowance = deleteVariableAllowance;
const database_1 = require("../config/database");
async function getAllVariableAllowances() {
    const [rows] = await database_1.dbPool.query("SELECT * FROM variable_allowances ORDER BY month_key DESC");
    return rows;
}
async function getVariableAllowanceById(id) {
    const [rows] = await database_1.dbPool.query("SELECT * FROM variable_allowances WHERE id = ?", [id]);
    const allowances = rows;
    return allowances.length > 0 ? allowances[0] : null;
}
async function getVariableAllowancesByEmployee(employee_id) {
    const [rows] = await database_1.dbPool.query("SELECT * FROM variable_allowances WHERE employee_id = ? ORDER BY month_key DESC", [employee_id]);
    return rows;
}
async function createVariableAllowance(allowance) {
    const { employee_id, month_key, target_achievement, sales_commission, other_allowance } = allowance;
    const [result] = await database_1.dbPool.query("INSERT INTO variable_allowances (employee_id, month_key, target_achievement, sales_commission, other_allowance) VALUES (?, ?, ?, ?, ?)", [employee_id, month_key, target_achievement || 0, sales_commission || 0, other_allowance || 0]);
    return { id: result.insertId, ...allowance };
}
async function updateVariableAllowance(id, allowance) {
    const { target_achievement, sales_commission, other_allowance } = allowance;
    await database_1.dbPool.query("UPDATE variable_allowances SET target_achievement = ?, sales_commission = ?, other_allowance = ? WHERE id = ?", [target_achievement, sales_commission, other_allowance, id]);
    return { id, ...allowance };
}
async function deleteVariableAllowance(id) {
    await database_1.dbPool.query("DELETE FROM variable_allowances WHERE id = ?", [id]);
    return { id };
}
