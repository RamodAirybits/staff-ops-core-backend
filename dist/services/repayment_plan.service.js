"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getAllRepaymentPlans = getAllRepaymentPlans;
exports.getRepaymentPlanById = getRepaymentPlanById;
exports.getRepaymentPlansByEmployee = getRepaymentPlansByEmployee;
exports.createRepaymentPlan = createRepaymentPlan;
exports.updateRepaymentPlan = updateRepaymentPlan;
exports.deleteRepaymentPlan = deleteRepaymentPlan;
const database_1 = require("../config/database");
async function getAllRepaymentPlans() {
    const [rows] = await database_1.dbPool.query("SELECT * FROM repayment_plans ORDER BY created_at DESC");
    return rows;
}
async function getRepaymentPlanById(id) {
    const [rows] = await database_1.dbPool.query("SELECT * FROM repayment_plans WHERE id = ?", [id]);
    const plans = rows;
    return plans.length > 0 ? plans[0] : null;
}
async function getRepaymentPlansByEmployee(employee_id) {
    const [rows] = await database_1.dbPool.query("SELECT * FROM repayment_plans WHERE employee_id = ? ORDER BY created_at DESC", [employee_id]);
    return rows;
}
async function createRepaymentPlan(plan) {
    const { id, type, employee_id, amount, start_month_key, duration_months, status, finished_at_month_key } = plan;
    await database_1.dbPool.query("INSERT INTO repayment_plans (id, type, employee_id, amount, start_month_key, duration_months, status, finished_at_month_key) VALUES (?, ?, ?, ?, ?, ?, ?, ?)", [id, type, employee_id, amount, start_month_key, duration_months, status || 'InProgress', finished_at_month_key || null]);
    return { ...plan };
}
async function updateRepaymentPlan(id, plan) {
    const { type, amount, start_month_key, duration_months, status, finished_at_month_key } = plan;
    await database_1.dbPool.query("UPDATE repayment_plans SET type = COALESCE(?, type), amount = COALESCE(?, amount), start_month_key = COALESCE(?, start_month_key), duration_months = COALESCE(?, duration_months), status = COALESCE(?, status), finished_at_month_key = COALESCE(?, finished_at_month_key) WHERE id = ?", [type, amount, start_month_key, duration_months, status, finished_at_month_key, id]);
    return { id, ...plan };
}
async function deleteRepaymentPlan(id) {
    await database_1.dbPool.query("DELETE FROM repayment_plans WHERE id = ?", [id]);
    return { id };
}
