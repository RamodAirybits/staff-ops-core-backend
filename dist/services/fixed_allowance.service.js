"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getAllFixedAllowances = getAllFixedAllowances;
exports.getFixedAllowanceById = getFixedAllowanceById;
exports.createFixedAllowance = createFixedAllowance;
exports.updateFixedAllowance = updateFixedAllowance;
exports.deleteFixedAllowance = deleteFixedAllowance;
const database_1 = require("../config/database");
async function getAllFixedAllowances() {
    const [rows] = await database_1.dbPool.query("SELECT * FROM fixed_allowances");
    return rows;
}
async function getFixedAllowanceById(employee_id) {
    const [rows] = await database_1.dbPool.query("SELECT * FROM fixed_allowances WHERE employee_id = ?", [employee_id]);
    const allowances = rows;
    return allowances.length > 0 ? allowances[0] : null;
}
async function createFixedAllowance(allowance) {
    const { employee_id, allowance01, allowance01_type, allowance02, allowance02_type, allowance03, allowance03_type } = allowance;
    await database_1.dbPool.query("INSERT INTO fixed_allowances (employee_id, allowance01, allowance01_type, allowance02, allowance02_type, allowance03, allowance03_type) VALUES (?, ?, ?, ?, ?, ?, ?)", [employee_id, allowance01 || 0, allowance01_type || null, allowance02 || 0, allowance02_type || null, allowance03 || 0, allowance03_type || null]);
    return { ...allowance };
}
async function updateFixedAllowance(employee_id, allowance) {
    const { allowance01, allowance01_type, allowance02, allowance02_type, allowance03, allowance03_type } = allowance;
    await database_1.dbPool.query("UPDATE fixed_allowances SET allowance01 = ?, allowance01_type = ?, allowance02 = ?, allowance02_type = ?, allowance03 = ?, allowance03_type = ? WHERE employee_id = ?", [allowance01, allowance01_type, allowance02, allowance02_type, allowance03, allowance03_type, employee_id]);
    return { employee_id, ...allowance };
}
async function deleteFixedAllowance(employee_id) {
    await database_1.dbPool.query("DELETE FROM fixed_allowances WHERE employee_id = ?", [employee_id]);
    return { employee_id };
}
