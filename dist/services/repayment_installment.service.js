"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getAllRepaymentInstallments = getAllRepaymentInstallments;
exports.getRepaymentInstallmentById = getRepaymentInstallmentById;
exports.getRepaymentInstallmentsByPlan = getRepaymentInstallmentsByPlan;
exports.createRepaymentInstallment = createRepaymentInstallment;
exports.updateRepaymentInstallment = updateRepaymentInstallment;
exports.deleteRepaymentInstallment = deleteRepaymentInstallment;
const database_1 = require("../config/database");
async function getAllRepaymentInstallments() {
    const [rows] = await database_1.dbPool.query("SELECT * FROM repayment_installments ORDER BY month_key DESC");
    return rows;
}
async function getRepaymentInstallmentById(id) {
    const [rows] = await database_1.dbPool.query("SELECT * FROM repayment_installments WHERE id = ?", [id]);
    const installments = rows;
    return installments.length > 0 ? installments[0] : null;
}
async function getRepaymentInstallmentsByPlan(plan_id) {
    const [rows] = await database_1.dbPool.query("SELECT * FROM repayment_installments WHERE plan_id = ? ORDER BY month_key ASC", [plan_id]);
    return rows;
}
async function createRepaymentInstallment(installment) {
    const { plan_id, month_key, status } = installment;
    const [result] = await database_1.dbPool.query("INSERT INTO repayment_installments (plan_id, month_key, status) VALUES (?, ?, ?)", [plan_id, month_key, status || 'Pending']);
    return { id: result.insertId, ...installment };
}
async function updateRepaymentInstallment(id, installment) {
    const { status } = installment;
    await database_1.dbPool.query("UPDATE repayment_installments SET status = ? WHERE id = ?", [status, id]);
    return { id, ...installment };
}
async function deleteRepaymentInstallment(id) {
    await database_1.dbPool.query("DELETE FROM repayment_installments WHERE id = ?", [id]);
    return { id };
}
