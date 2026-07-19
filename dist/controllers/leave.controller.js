"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getLeaveMonthSummary = exports.applyLeave = exports.allocateLeaves = void 0;
const database_1 = require("../config/database");
const allocateLeaves = async (req, res) => {
    const { employeeId, year, annualLeaves, sickLeaves, casualLeaves, halfDays } = req.body;
    try {
        const [existing] = await database_1.dbPool.query("SELECT id FROM leave_allocations WHERE employee_id = ? AND year = ?", [employeeId, year]);
        if (existing.length > 0) {
            await database_1.dbPool.query(`UPDATE leave_allocations 
         SET annual_leaves = ?, sick_leaves = ?, casual_leaves = ?, half_days = ?
         WHERE employee_id = ? AND year = ?`, [annualLeaves || 0, sickLeaves || 0, casualLeaves || 0, halfDays || 0, employeeId, year]);
        }
        else {
            await database_1.dbPool.query(`INSERT INTO leave_allocations (employee_id, year, annual_leaves, sick_leaves, casual_leaves, half_days)
         VALUES (?, ?, ?, ?, ?, ?)`, [employeeId, year, annualLeaves || 0, sickLeaves || 0, casualLeaves || 0, halfDays || 0]);
        }
        res.json({ message: "Leave allocation saved successfully." });
    }
    catch (error) {
        console.error("Allocate Leaves error:", error);
        res.status(500).json({ error: "Internal server error" });
    }
};
exports.allocateLeaves = allocateLeaves;
const applyLeave = async (req, res) => {
    const { employeeId, type, startDate, endDate, reason } = req.body;
    try {
        const start = new Date(startDate);
        const end = new Date(endDate);
        const days = Math.floor((end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24)) + 1;
        const year = start.getFullYear();
        // Fetch allocation
        const [allocations] = await database_1.dbPool.query("SELECT * FROM leave_allocations WHERE employee_id = ? AND year = ?", [employeeId, year]);
        let noPayDays = days;
        if (allocations.length > 0) {
            const alloc = allocations[0];
            const leaveTypeMap = {
                'Annual': 'annual_leaves',
                'Sick': 'sick_leaves',
                'Casual': 'casual_leaves'
            };
            const col = leaveTypeMap[type];
            if (col && alloc[col] >= days) {
                noPayDays = 0;
                // Deduct from allocation
                await database_1.dbPool.query(`UPDATE leave_allocations SET ${col} = ${col} - ? WHERE id = ?`, [days, alloc.id]);
            }
            else if (col) {
                // Partial or full no pay
                noPayDays = days - alloc[col];
                await database_1.dbPool.query(`UPDATE leave_allocations SET ${col} = 0 WHERE id = ?`, [alloc.id]);
            }
        }
        await database_1.dbPool.query(`INSERT INTO leave_requests (employee_id, type, start_date, end_date, reason, status, no_pay_days)
       VALUES (?, ?, ?, ?, ?, 'approved', ?)`, [employeeId, type, startDate, endDate, reason, noPayDays]);
        res.json({ message: "Leave applied successfully.", noPayDays });
    }
    catch (error) {
        console.error("Apply Leave error:", error);
        res.status(500).json({ error: "Internal server error" });
    }
};
exports.applyLeave = applyLeave;
const getLeaveMonthSummary = async (req, res) => {
    const { month } = req.params; // Format: YYYY-MM
    try {
        const [rows] = await database_1.dbPool.query(`
      SELECT employee_id, SUM(no_pay_days) as total_no_pay_days
      FROM leave_requests
      WHERE DATE_FORMAT(start_date, '%Y-%m') = ? OR DATE_FORMAT(end_date, '%Y-%m') = ?
      GROUP BY employee_id
    `, [month, month]);
        res.json(rows);
    }
    catch (error) {
        console.error("Leave Month Summary error:", error);
        res.status(500).json({ error: "Internal server error" });
    }
};
exports.getLeaveMonthSummary = getLeaveMonthSummary;
