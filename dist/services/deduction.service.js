"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getAllDeductions = getAllDeductions;
exports.getDeductionById = getDeductionById;
exports.getDeductionsByEmployee = getDeductionsByEmployee;
exports.createDeduction = createDeduction;
exports.updateDeduction = updateDeduction;
exports.deleteDeduction = deleteDeduction;
const database_1 = require("../config/database");
async function getAllDeductions() {
    const [rows] = await database_1.dbPool.query("SELECT * FROM deductions ORDER BY month_key DESC");
    return rows;
}
async function getDeductionById(id) {
    const [rows] = await database_1.dbPool.query("SELECT * FROM deductions WHERE id = ?", [id]);
    const deductions = rows;
    return deductions.length > 0 ? deductions[0] : null;
}
async function getDeductionsByEmployee(employee_id) {
    const [rows] = await database_1.dbPool.query("SELECT * FROM deductions WHERE employee_id = ? ORDER BY month_key DESC", [employee_id]);
    return rows;
}
async function createDeduction(deduction) {
    const { employee_id, month_key, epf8, welfare, festival_advance, office_loan, salary_advance } = deduction;
    const [result] = await database_1.dbPool.query("INSERT INTO deductions (employee_id, month_key, epf8, welfare, festival_advance, office_loan, salary_advance) VALUES (?, ?, ?, ?, ?, ?, ?)", [employee_id, month_key, epf8 || 0, welfare || 0, festival_advance || 0, office_loan || 0, salary_advance || 0]);
    return { id: result.insertId, ...deduction };
}
async function updateDeduction(id, deduction) {
    const { epf8, welfare, festival_advance, office_loan, salary_advance } = deduction;
    await database_1.dbPool.query("UPDATE deductions SET epf8 = ?, welfare = ?, festival_advance = ?, office_loan = ?, salary_advance = ? WHERE id = ?", [epf8, welfare, festival_advance, office_loan, salary_advance, id]);
    return { id, ...deduction };
}
async function deleteDeduction(id) {
    await database_1.dbPool.query("DELETE FROM deductions WHERE id = ?", [id]);
    return { id };
}
