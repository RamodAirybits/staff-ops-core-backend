"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getAttendanceMonthSummary = exports.getAttendanceByDateRange = exports.getAttendanceByDate = exports.uploadAttendance = void 0;
const database_1 = require("../config/database");
const uploadAttendance = async (req, res) => {
    const { date, records } = req.body;
    if (!date || !records || !Array.isArray(records)) {
        res.status(400).json({ error: "Invalid payload. Expected { date: string, records: array }" });
        return;
    }
    try {
        const connection = await database_1.dbPool.getConnection();
        await connection.beginTransaction();
        try {
            const updatedMonths = new Set();
            const skippedRecords = [];
            for (const record of records) {
                // Find employee by name or ID. Usually we expect an ID but the frontend might just have a name or parsed ID
                let employeeId = record.employeeId;
                // Normalize employeeId if it exists
                if (employeeId && employeeId !== "—") {
                    // Cleanup PR prefix if any
                    if (typeof employeeId === 'string' && employeeId.startsWith('PR')) {
                        const raw = employeeId.replace('PR', '');
                        employeeId = `EID${raw.padStart(4, '0')}`;
                    }
                    else if (/^\d+$/.test(String(employeeId))) {
                        employeeId = `EID${String(employeeId).padStart(4, '0')}`;
                    }
                }
                // Verify if the employee exists in the database
                let empExists = false;
                if (employeeId && employeeId !== "—") {
                    const [empRows] = await connection.query("SELECT id FROM employees WHERE id = ?", [employeeId]);
                    if (empRows.length > 0) {
                        empExists = true;
                    }
                }
                // If employee not found by ID, skip
                if (!empExists) {
                    console.log(`[Upload Attendance] Employee not found for ID: ${record.employeeId} (Name: ${record.employeeName})`);
                    skippedRecords.push(`${record.employeeName || "Unknown"} (ID: ${record.employeeId || "None"})`);
                    continue;
                }
                const clockIn = record.inTime === "—" ? null : record.inTime;
                const clockOut = record.outTime === "—" ? null : record.outTime;
                let status = "present";
                if (!clockIn && !clockOut) {
                    status = "absent";
                }
                const otHours = record.otHours || 0;
                const otAmount = otHours * 200;
                let recordDate = record.recordDate || date;
                const recordMonthKey = recordDate.substring(0, 7);
                updatedMonths.add(`${employeeId}|${recordMonthKey}`);
                // Check if there is already an entry for this employee and date
                const [existing] = await connection.query("SELECT id FROM attendance WHERE employee_id = ? AND record_date = ?", [employeeId, recordDate]);
                if (existing.length > 0) {
                    await connection.query(`UPDATE attendance 
             SET clock_in = ?, clock_out = ?, status = ?, ot_hours = ?, ot_amount = ?, late_minutes = ?, early_minutes = ?
             WHERE id = ?`, [clockIn, clockOut, status, otHours, otAmount, record.lateMinutes || 0, record.earlyMinutes || 0, existing[0].id]);
                }
                else {
                    await connection.query(`INSERT INTO attendance (employee_id, record_date, clock_in, clock_out, status, ot_hours, ot_amount, late_minutes, early_minutes)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`, [employeeId, recordDate, clockIn, clockOut, status, otHours, otAmount, record.lateMinutes || 0, record.earlyMinutes || 0]);
                }
            }
            // Update OT Records table for Payroll integration
            for (const item of updatedMonths) {
                const [empId, monthKey] = item.split('|');
                const [sumRows] = await connection.query("SELECT SUM(ot_amount) as total_ot FROM attendance WHERE employee_id = ? AND DATE_FORMAT(record_date, '%Y-%m') = ?", [empId, monthKey]);
                const totalOt = sumRows[0]?.total_ot || 0;
                await connection.query(`INSERT INTO ot_records (employee_id, month_key, amount) 
           VALUES (?, ?, ?) 
           ON DUPLICATE KEY UPDATE amount = ?`, [empId, monthKey, totalOt, totalOt]);
            }
            await connection.commit();
            res.json({
                message: "Attendance records saved successfully.",
                savedCount: records.length - skippedRecords.length,
                skippedCount: skippedRecords.length,
                skippedEmployees: skippedRecords
            });
        }
        catch (error) {
            await connection.rollback();
            throw error;
        }
        finally {
            connection.release();
        }
    }
    catch (error) {
        console.error("Upload Attendance error:", error);
        res.status(500).json({ error: "Internal server error" });
    }
};
exports.uploadAttendance = uploadAttendance;
const getAttendanceByDate = async (req, res) => {
    const { date } = req.params;
    try {
        const [rows] = await database_1.dbPool.query(`
      SELECT a.*, e.name as employee_name, e.department, e.role 
      FROM attendance a
      JOIN employees e ON a.employee_id = e.id
      WHERE a.record_date = ?
    `, [date]);
        res.json(rows);
    }
    catch (error) {
        console.error("Get Attendance error:", error);
        res.status(500).json({ error: "Internal server error" });
    }
};
exports.getAttendanceByDate = getAttendanceByDate;
const getAttendanceByDateRange = async (req, res) => {
    const { start, end } = req.query;
    if (!start || !end) {
        res.status(400).json({ error: "Missing start or end query parameters" });
        return;
    }
    try {
        const [rows] = await database_1.dbPool.query(`
      SELECT a.*, e.name as employee_name, e.department, e.role 
      FROM attendance a
      JOIN employees e ON a.employee_id = e.id
      WHERE a.record_date >= ? AND a.record_date <= ?
      ORDER BY a.record_date DESC
    `, [start, end]);
        res.json(rows);
    }
    catch (error) {
        console.error("Get Attendance Range error:", error);
        res.status(500).json({ error: "Internal server error" });
    }
};
exports.getAttendanceByDateRange = getAttendanceByDateRange;
const getAttendanceMonthSummary = async (req, res) => {
    const { month } = req.params; // Format: YYYY-MM
    try {
        const [rows] = await database_1.dbPool.query(`
      SELECT employee_id, SUM(ot_amount) as total_ot_amount, SUM(ot_hours) as total_ot_hours
      FROM attendance
      WHERE DATE_FORMAT(record_date, '%Y-%m') = ?
      GROUP BY employee_id
    `, [month]);
        res.json(rows);
    }
    catch (error) {
        console.error("Month Summary error:", error);
        res.status(500).json({ error: "Internal server error" });
    }
};
exports.getAttendanceMonthSummary = getAttendanceMonthSummary;
