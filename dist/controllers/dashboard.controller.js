"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getDashboardStats = void 0;
const database_1 = require("../config/database");
const getDashboardStats = async (req, res) => {
    try {
        // Total Employees
        const [empRes] = await database_1.dbPool.query("SELECT count(id) as total_employees FROM employees WHERE status = 'active'");
        const totalEmployees = empRes[0].total_employees;
        // Total Departments
        const [deptRes] = await database_1.dbPool.query("SELECT count(DISTINCT department) as total_departments FROM employees WHERE status = 'active' AND department IS NOT NULL AND department != ''");
        const totalDepartments = deptRes[0].total_departments;
        // Payroll Stats (overall approved)
        const [payrollRes] = await database_1.dbPool.query("SELECT SUM(nett_salary) as total_nett, SUM(total_allowance) as total_allowance, SUM(total_deduction) as total_deduction FROM salary_approvals WHERE status = 'Approved'");
        const totalPayroll = payrollRes[0].total_nett || 0;
        const totalAllowances = payrollRes[0].total_allowance || 0;
        const totalDeductions = payrollRes[0].total_deduction || 0;
        // Asset Management (by status)
        const [assetStatusRes] = await database_1.dbPool.query("SELECT status, count(id) as count, sum(value) as total_value FROM assets GROUP BY status");
        const assetStats = assetStatusRes.map((r) => ({
            name: r.status,
            value: r.count,
            totalValue: r.total_value || 0
        }));
        // Department Distribution
        const [deptDistRes] = await database_1.dbPool.query("SELECT department, count(id) as count FROM employees WHERE status = 'active' AND department IS NOT NULL AND department != '' GROUP BY department ORDER BY count DESC LIMIT 6");
        const departmentStats = deptDistRes.map((r) => ({
            name: r.department,
            value: r.count
        }));
        res.json({
            totalEmployees,
            totalDepartments,
            totalPayroll,
            allowanceVsDeduction: [
                { name: "Allowances", value: totalAllowances },
                { name: "Deductions", value: totalDeductions }
            ],
            assetStats,
            departmentStats
        });
    }
    catch (error) {
        console.error("Dashboard Stats error:", error);
        res.status(500).json({ error: "Internal server error fetching dashboard stats" });
    }
};
exports.getDashboardStats = getDashboardStats;
