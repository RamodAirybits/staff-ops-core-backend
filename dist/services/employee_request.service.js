"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getAllEmployeeRequests = getAllEmployeeRequests;
exports.getEmployeeRequestById = getEmployeeRequestById;
exports.getEmployeeRequestsByEmployee = getEmployeeRequestsByEmployee;
exports.createEmployeeRequest = createEmployeeRequest;
exports.updateEmployeeRequest = updateEmployeeRequest;
exports.deleteEmployeeRequest = deleteEmployeeRequest;
const database_1 = require("../config/database");
async function getAllEmployeeRequests() {
    const [rows] = await database_1.dbPool.query("SELECT * FROM employee_requests ORDER BY date_time DESC");
    return rows;
}
async function getEmployeeRequestById(id) {
    const [rows] = await database_1.dbPool.query("SELECT * FROM employee_requests WHERE id = ?", [id]);
    const requests = rows;
    return requests.length > 0 ? requests[0] : null;
}
async function getEmployeeRequestsByEmployee(employee_id) {
    const [rows] = await database_1.dbPool.query("SELECT * FROM employee_requests WHERE employee_id = ? ORDER BY date_time DESC", [employee_id]);
    return rows;
}
async function createEmployeeRequest(request) {
    const { id, type, employee_id, amount, reason, repayment_months, repayment_start_month_key, date_requested, date_time, status } = request;
    await database_1.dbPool.query("INSERT INTO employee_requests (id, type, employee_id, amount, reason, repayment_months, repayment_start_month_key, date_requested, date_time, status) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)", [id, type, employee_id, amount, reason || null, repayment_months || 1, repayment_start_month_key || null, date_requested || null, date_time || new Date(), status || 'Pending']);
    return { ...request };
}
async function updateEmployeeRequest(id, request) {
    const { type, amount, reason, repayment_months, repayment_start_month_key, date_requested, status } = request;
    await database_1.dbPool.query("UPDATE employee_requests SET type = COALESCE(?, type), amount = COALESCE(?, amount), reason = COALESCE(?, reason), repayment_months = COALESCE(?, repayment_months), repayment_start_month_key = COALESCE(?, repayment_start_month_key), date_requested = COALESCE(?, date_requested), status = COALESCE(?, status) WHERE id = ?", [type, amount, reason, repayment_months, repayment_start_month_key, date_requested, status, id]);
    return getEmployeeRequestById(id);
}
async function deleteEmployeeRequest(id) {
    await database_1.dbPool.query("DELETE FROM employee_requests WHERE id = ?", [id]);
    return { id };
}
