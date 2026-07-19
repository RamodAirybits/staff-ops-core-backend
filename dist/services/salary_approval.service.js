"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getAllSalaryApprovals = getAllSalaryApprovals;
exports.getSalaryApprovalById = getSalaryApprovalById;
exports.getSalaryApprovalsByEmployee = getSalaryApprovalsByEmployee;
exports.createSalaryApproval = createSalaryApproval;
exports.updateSalaryApproval = updateSalaryApproval;
exports.deleteSalaryApproval = deleteSalaryApproval;
const database_1 = require("../config/database");
const ALLOWED_COLUMNS = [
    'id',
    'employee_id',
    'company',
    'total_salary',
    'total_allowance',
    'total_deduction',
    'nett_salary',
    'ot_amount',
    'pay_period',
    'date',
    'status',
    'fixed_allowance',
    'target_achievement',
    'sales_commission',
    'variable_other',
    'epf8',
    'welfare',
    'festival_advance',
    'office_loan',
    'salary_advance',
    'gross_salary',
    'no_pay_amount'
];
function sanitizeApproval(approval) {
    const sanitized = {};
    for (const col of ALLOWED_COLUMNS) {
        if (col in approval) {
            sanitized[col] = approval[col];
        }
    }
    return sanitized;
}
async function getAllSalaryApprovals() {
    const [rows] = await database_1.dbPool.query(`
    SELECT sa.*, e.name AS employee_name, e.department, e.role 
    FROM salary_approvals sa
    LEFT JOIN employees e ON sa.employee_id = e.id
    ORDER BY sa.date DESC
  `);
    return rows;
}
async function getSalaryApprovalById(id) {
    const [rows] = await database_1.dbPool.query(`
    SELECT sa.*, e.name AS employee_name, e.department, e.role 
    FROM salary_approvals sa
    LEFT JOIN employees e ON sa.employee_id = e.id
    WHERE sa.id = ?
  `, [id]);
    const approvals = rows;
    return approvals.length > 0 ? approvals[0] : null;
}
async function getSalaryApprovalsByEmployee(employee_id) {
    const [rows] = await database_1.dbPool.query(`
    SELECT sa.*, e.name AS employee_name, e.department, e.role 
    FROM salary_approvals sa
    LEFT JOIN employees e ON sa.employee_id = e.id
    WHERE sa.employee_id = ? 
    ORDER BY sa.date DESC
  `, [employee_id]);
    return rows;
}
async function createSalaryApproval(approval) {
    const sanitized = sanitizeApproval(approval);
    const fields = Object.keys(sanitized);
    const placeholders = fields.map(() => '?').join(', ');
    const values = Object.values(sanitized);
    await database_1.dbPool.query(`INSERT INTO salary_approvals (${fields.join(', ')}) VALUES (${placeholders})`, values);
    return { ...approval };
}
async function updateSalaryApproval(id, approval) {
    const sanitized = sanitizeApproval(approval);
    const fields = Object.keys(sanitized);
    if (fields.length === 0)
        return { id, ...approval };
    const setClause = fields.map(field => `${field} = ?`).join(', ');
    const values = [...Object.values(sanitized), id];
    await database_1.dbPool.query(`UPDATE salary_approvals SET ${setClause} WHERE id = ?`, values);
    return { id, ...approval };
}
async function deleteSalaryApproval(id) {
    await database_1.dbPool.query("DELETE FROM salary_approvals WHERE id = ?", [id]);
    return { sa_id: id };
}
