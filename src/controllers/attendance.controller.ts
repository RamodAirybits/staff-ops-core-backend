import { Request, Response } from "express";
import { dbPool } from "../config/database";
import { processCheckinoutToAttendance } from "../services/zkteco.service";

export const uploadAttendance = async (req: Request, res: Response): Promise<void> => {
  const { date, records } = req.body;
  
  if (!date || !records || !Array.isArray(records)) {
    res.status(400).json({ error: "Invalid payload. Expected { date: string, records: array }" });
    return;
  }

  try {
    const connection = await dbPool.getConnection();
    await connection.beginTransaction();

    try {
      const updatedMonths = new Set<string>();
      const skippedRecords: string[] = [];

      // Fetch all holidays for batch processing
      const [holidayRows]: any = await connection.query("SELECT date FROM holidays");
      const holidayDates = new Set(holidayRows.map((row: any) => {
        const d = new Date(row.date);
        return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
      }));

      for (const record of records) {
        // Find employee by name or ID. Usually we expect an ID but the frontend might just have a name or parsed ID
        let employeeId = record.employeeId;
        
        // Normalize employeeId if it exists
        if (employeeId && employeeId !== "—") {
           // Cleanup PR prefix if any
           if (typeof employeeId === 'string' && employeeId.startsWith('PR')) {
               const raw = employeeId.replace('PR', '');
               employeeId = `EID${raw.padStart(4, '0')}`;
           } else if (/^\d+$/.test(String(employeeId))) {
               employeeId = `EID${String(employeeId).padStart(4, '0')}`;
           }
        }

        // Verify if the employee exists in the database and fetch shift details
        let empExists = false;
        const recordDate = date;
        let dayType = 'weekday';
        const jsDate = new Date(recordDate);
        if (jsDate.getDay() === 0) dayType = 'sunday';
        else if (jsDate.getDay() === 6) dayType = 'saturday';
        if (holidayDates.has(recordDate)) dayType = 'holiday';

        let targetShiftCol = "e.shift_id";
        if (dayType === "saturday") targetShiftCol = "COALESCE(e.saturday_shift_id, e.shift_id)";
        if (dayType === "sunday") targetShiftCol = "COALESCE(e.sunday_shift_id, e.shift_id)";

        let empData: any = null;
        if (employeeId && employeeId !== "—") {
          const [empRows]: any = await connection.query(`
            SELECT e.id, e.ot_enabled, e.early_ot_enabled, e.evening_ot_enabled, e.shift_id,
                   s.id as active_shift_id, s.on_duty_time, s.off_duty_time, s.late_grace_minutes, s.early_leave_grace_minutes,
                   s.ot_eligible, s.early_ot_start_time, s.evening_ot_start_time,
                   s.weekend_entire_ot, s.holiday_entire_ot, s.weekend_ot_multiplier, s.holiday_ot_multiplier, s.sunday_ot_multiplier, s.normal_ot_rate,
                   s.saturday_on_duty_time, s.saturday_off_duty_time,
                   s.saturday_late_grace_minutes, s.saturday_early_leave_grace_minutes,
                   s.saturday_early_ot_start_time, s.saturday_evening_ot_start_time
            FROM employees e
            LEFT JOIN shifts s ON s.id = e.shift_id
            WHERE e.id = ?
          `, [employeeId]);
          
          if (empRows.length > 0) {
             empExists = true;
             empData = empRows[0];
          }
        }

        // If employee not found by ID or no shift assigned, skip
        if (!empExists || !empData.shift_id) {
           console.log(`[Upload Attendance] Employee not found or no shift assigned for ID: ${record.employeeId} (Name: ${record.employeeName})`);
           skippedRecords.push(`${record.employeeName || "Unknown"} (ID: ${record.employeeId || "None"})`);
           continue;
        }

        // if (holidayDates.has(recordDate)) dayType = 'holiday'; (moved above)

        // Add to updatedMonths for OT aggregation
        updatedMonths.add(`${employeeId}|${recordDate.substring(0, 7)}`);

        const shiftOtEligible = empData.ot_eligible === 1;
        const earlyOtEnabledForEmp = empData.early_ot_enabled === 1 && shiftOtEligible;
        const eveningOtEnabledForEmp = empData.evening_ot_enabled === 1 && shiftOtEligible;
        const generalOtEnabledForEmp = empData.ot_enabled === 1 && shiftOtEligible;
        
        const clockIn = record.inTime === "—" ? null : record.inTime;
        const clockOut = record.outTime === "—" ? null : record.outTime;
        let status = "present";
        
        if (!clockIn && !clockOut) {
          status = "absent";
        }

        const isSaturday = dayType === 'saturday';
        const isSundayOrHoliday = dayType === 'sunday' || dayType === 'holiday';
        const isHoliday = dayType === 'holiday';

        // Compute OT split based on shift settings, using Saturday-specific fields where applicable
        const shiftStartMinutes = isSaturday && empData.saturday_on_duty_time
          ? timeStringToMinutes(empData.saturday_on_duty_time)
          : timeStringToMinutes(empData.on_duty_time);
        const shiftEndMinutes = isSaturday && empData.saturday_off_duty_time
          ? timeStringToMinutes(empData.saturday_off_duty_time)
          : timeStringToMinutes(empData.off_duty_time);
        const lateGrace = isSaturday
          ? (empData.saturday_late_grace_minutes ?? empData.late_grace_minutes ?? 0)
          : (empData.late_grace_minutes ?? 0);
        const earlyLeaveGrace = isSaturday
          ? (empData.saturday_early_leave_grace_minutes ?? empData.early_leave_grace_minutes ?? 0)
          : (empData.early_leave_grace_minutes ?? 0);
        const morningOtTrigger = isSaturday
          ? (empData.saturday_early_ot_start_time ? timeStringToMinutes(empData.saturday_early_ot_start_time) : shiftStartMinutes)
          : (empData.early_ot_start_time ? timeStringToMinutes(empData.early_ot_start_time) : shiftStartMinutes);
        const eveningOtTrigger = isSaturday
          ? (empData.saturday_evening_ot_start_time ? timeStringToMinutes(empData.saturday_evening_ot_start_time) : shiftEndMinutes)
          : (empData.evening_ot_start_time ? timeStringToMinutes(empData.evening_ot_start_time) : shiftEndMinutes);

        const inMinutes = clockIn ? timeStringToMinutes(clockIn) : null;
        const outMinutes = clockOut ? timeStringToMinutes(clockOut) : null;

        let earlyOtMinutes = 0;
        let eveningOtMinutes = 0;
        let lateMinutes = 0;
        let earlyMinutes = 0;

        if (isSundayOrHoliday) {
          // Sunday and Holiday: all hours = OT, no shift rules, no late/early penalties
          if (inMinutes !== null && outMinutes !== null && outMinutes > inMinutes) {
            eveningOtMinutes = outMinutes - inMinutes;
          }
        } else {
          // Weekday or Saturday: use shift-based timing fields (already resolved above per day type)
          if (inMinutes !== null) {
            if (earlyOtEnabledForEmp && inMinutes < morningOtTrigger) {
              earlyOtMinutes = morningOtTrigger - inMinutes;
            }
            if (inMinutes > (shiftStartMinutes + lateGrace)) {
              lateMinutes = (inMinutes - shiftStartMinutes) - lateGrace;
            }
          }
          if (outMinutes !== null) {
            if (eveningOtEnabledForEmp && outMinutes > eveningOtTrigger) {
              eveningOtMinutes = outMinutes - eveningOtTrigger;
            }
            if (outMinutes < (shiftEndMinutes - earlyLeaveGrace)) {
              earlyMinutes = shiftEndMinutes - outMinutes;
            }
          }
        }

        const totalOtMinutes = earlyOtMinutes + eveningOtMinutes;
        const earlyOtHours = (earlyOtMinutes / 60);
        const eveningOtHours = (eveningOtMinutes / 60);
        const otHours = (totalOtMinutes / 60);

        let multiplier = 1.0;
        if (isHoliday) multiplier = parseFloat(empData.holiday_ot_multiplier) || 2.0;
        else if (dayType === 'sunday') multiplier = parseFloat(empData.sunday_ot_multiplier) || 2.0;
        else if (isSaturday) multiplier = parseFloat(empData.weekend_ot_multiplier) || 1.0;
        
        const otRate = parseFloat(empData.normal_ot_rate) || 200;
        const finalRate = otRate * multiplier;
        const otAmount = (otHours * finalRate);

        status = (clockIn && clockOut) ? "present" : "absent";
        
        const earlyOtHoursFixed = earlyOtHours.toFixed(2);
        const eveningOtHoursFixed = eveningOtHours.toFixed(2);
        const otHoursFixed = otHours.toFixed(2);
        const otAmountFixed = otAmount.toFixed(2);
        const lateMinutesFixed = lateMinutes;
        const earlyMinutesFixed = earlyMinutes;


        // Check if there is already an entry for this employee and date
        const [existing]: any = await connection.query(
          "SELECT id FROM attendance WHERE employee_id = ? AND record_date = ?",
          [employeeId, recordDate]
        );

        if (existing.length > 0) {
          await connection.query(
            `UPDATE attendance 
             SET clock_in = ?, clock_out = ?, status = ?, ot_hours = ?, ot_amount = ?, late_minutes = ?, early_minutes = ?, day_type = ?, early_ot_hours = ?, evening_ot_hours = ?
             WHERE id = ?`,
            [clockIn, clockOut, status, otHoursFixed, otAmountFixed, lateMinutesFixed, earlyMinutesFixed, dayType, earlyOtHoursFixed, eveningOtHoursFixed, existing[0].id]
          );
        } else {
          await connection.query(
            `INSERT INTO attendance (employee_id, record_date, clock_in, clock_out, status, ot_hours, ot_amount, late_minutes, early_minutes, day_type, early_ot_hours, evening_ot_hours)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
            [employeeId, recordDate, clockIn, clockOut, status, otHoursFixed, otAmountFixed, lateMinutesFixed, earlyMinutesFixed, dayType, earlyOtHoursFixed, eveningOtHoursFixed]
          );
        }
      }

      // Update OT Records table for Payroll integration
      for (const item of updatedMonths) {
        const [empId, monthKey] = item.split('|');
        const [sumRows]: any = await connection.query(
          "SELECT SUM(ot_amount) as total_ot FROM attendance WHERE employee_id = ? AND DATE_FORMAT(record_date, '%Y-%m') = ?",
          [empId, monthKey]
        );
        const totalOt = sumRows[0]?.total_ot || 0;

        await connection.query(
          `INSERT INTO ot_records (employee_id, month_key, amount) 
           VALUES (?, ?, ?) 
           ON DUPLICATE KEY UPDATE amount = ?`,
          [empId, monthKey, totalOt, totalOt]
        );
      }
      
      await connection.commit();
      res.json({ 
        message: "Attendance records saved successfully.",
        savedCount: records.length - skippedRecords.length,
        skippedCount: skippedRecords.length,
        skippedEmployees: skippedRecords
      });
    } catch (error) {
      await connection.rollback();
      throw error;
    } finally {
      connection.release();
    }
  } catch (error) {
    console.error("Upload Attendance error:", error);
    res.status(500).json({ error: "Internal server error" });
  }
};

export const getAttendanceByDate = async (req: Request, res: Response): Promise<void> => {
  const { date } = req.params;

  try {
    const [rows] = await dbPool.query(`
      SELECT a.*, e.name as employee_name, e.department, e.role 
      FROM attendance a
      JOIN employees e ON a.employee_id = e.id
      WHERE a.record_date = ? AND e.category = 'office'
    `, [date]);

    res.json(rows);
  } catch (error) {
    console.error("Get Attendance error:", error);
    res.status(500).json({ error: "Internal server error" });
  }
};

const formatDateLocal = (val: any): string => {
  if (!val) return "";
  if (val instanceof Date) {
    const y = val.getFullYear();
    const m = String(val.getMonth() + 1).padStart(2, '0');
    const d = String(val.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }
  const str = String(val);
  if (str.includes('T')) {
    return str.split('T')[0];
  }
  return str.substring(0, 10);
};

export const getAttendanceByDateRange = async (req: Request, res: Response): Promise<void> => {
  const { start, end, allEmployees } = req.query;

  if (!start || !end) {
    res.status(400).json({ error: "Missing start or end query parameters" });
    return;
  }

  try {
    if (allEmployees === 'true') {
      // Return all active employees for each date in the range,
      // merged with existing attendance records.
      const [
        [employees],
        [attendanceRows]
      ]: any = await Promise.all([
        dbPool.query(
          "SELECT id, name, department, role FROM employees WHERE status != 'deleted' AND category = 'office' ORDER BY name ASC"
        ),
        dbPool.query(`
          SELECT a.*, e.name as employee_name, e.department, e.role 
          FROM attendance a
          JOIN employees e ON a.employee_id = e.id
          WHERE a.record_date >= ? AND a.record_date <= ? AND e.category = 'office'
        `, [start, end])
      ]);

      // Build a set of dates in the range
      const dates: string[] = [];
      const current = new Date(start as string);
      const endDate = new Date(end as string);
      while (current <= endDate) {
        dates.push(`${current.getFullYear()}-${String(current.getMonth() + 1).padStart(2, '0')}-${String(current.getDate()).padStart(2, '0')}`);
        current.setDate(current.getDate() + 1);
      }

      // Index existing records by employee_id + date
      const existingMap = new Map<string, any>();
      for (const row of attendanceRows) {
        const dateStr = formatDateLocal(row.record_date);
        existingMap.set(`${row.employee_id}|${dateStr}`, row);
      }

      // Merge: for each date and employee, either return the real record or a placeholder
      const merged: any[] = [];
      for (const dateStr of dates) {
        for (const emp of employees) {
          const key = `${emp.id}|${dateStr}`;
          const existing = existingMap.get(key);
          if (existing) {
            merged.push(existing);
          } else {
            // Placeholder row — no record exists yet
            merged.push({
              id: 0, // 0 signals "no DB record yet"
              employee_id: emp.id,
              employee_name: emp.name,
              department: emp.department,
              role: emp.role,
              record_date: dateStr,
              clock_in: null,
              clock_out: null,
              status: 'no-record',
              ot_hours: 0,
              ot_amount: 0,
              late_minutes: 0,
              early_minutes: 0,
              day_type: null,
            });
          }
        }
      }

      // Sort by date desc, then name asc
      merged.sort((a, b) => {
        const dateA = typeof a.record_date === 'string' ? a.record_date.substring(0, 10) : '';
        const dateB = typeof b.record_date === 'string' ? b.record_date.substring(0, 10) : '';
        if (dateA !== dateB) return dateB.localeCompare(dateA);
        return (a.employee_name || '').localeCompare(b.employee_name || '');
      });

      res.json(merged);
    } else {
      // Original behaviour: only employees with records
      const [rows] = await dbPool.query(`
        SELECT a.*, e.name as employee_name, e.department, e.role 
        FROM attendance a
        JOIN employees e ON a.employee_id = e.id
        WHERE a.record_date >= ? AND a.record_date <= ? AND e.category = 'office'
        ORDER BY a.record_date DESC, e.name ASC
      `, [start, end]);

      res.json(rows);
    }
  } catch (error) {
    console.error("Get Attendance Range error:", error);
    res.status(500).json({ error: "Internal server error" });
  }
};

/**
 * Create a blank attendance record for an employee on a given date.
 * Used when an employee has no record and the admin wants to fill it in manually.
 */
export const createBlankAttendanceRecord = async (req: Request, res: Response): Promise<void> => {
  const { employee_id, record_date, clock_in, clock_out } = req.body;

  if (!employee_id || !record_date) {
    res.status(400).json({ error: "employee_id and record_date are required" });
    return;
  }

  try {
    // Check if record already exists
    const [existing]: any = await dbPool.query(
      "SELECT id FROM attendance WHERE employee_id = ? AND record_date = ?",
      [employee_id, record_date]
    );

    if (existing.length > 0) {
      res.status(400).json({ error: "Record already exists for this employee on this date" });
      return;
    }

    const status = (clock_in || clock_out) ? 'present' : 'absent';

    // Determine day_type
    let dayType = 'weekday';
    const jsDate = new Date(record_date);
    if (jsDate.getDay() === 0) dayType = 'sunday';
    else if (jsDate.getDay() === 6) dayType = 'saturday';
    const [holidays]: any = await dbPool.query("SELECT id FROM holidays WHERE date = ?", [record_date]);
    if (holidays.length > 0) dayType = 'holiday';

    const [result]: any = await dbPool.query(
      `INSERT INTO attendance (employee_id, record_date, clock_in, clock_out, status, ot_hours, ot_amount, late_minutes, early_minutes, day_type, early_ot_hours, evening_ot_hours)
       VALUES (?, ?, ?, ?, ?, 0, 0, 0, 0, ?, 0, 0)`,
      [employee_id, record_date, clock_in || null, clock_out || null, status, dayType]
    );

    res.status(201).json({ id: result.insertId, message: "Attendance record created" });
  } catch (error) {
    console.error("Create Blank Attendance Record error:", error);
    res.status(500).json({ error: "Internal server error" });
  }
};

/**
 * Generate missing attendance records for all active employees for each date in a range.
 */
export const generateMissingRecords = async (req: Request, res: Response): Promise<void> => {
  const { start, end } = req.body;

  if (!start || !end) {
    res.status(400).json({ error: "start and end dates are required" });
    return;
  }

  try {
    // 1. Fetch all active employees of 'office' category
    const [employees]: any = await dbPool.query(
      "SELECT id FROM employees WHERE status != 'deleted' AND category = 'office'"
    );

    if (employees.length === 0) {
      res.json({ createdCount: 0, message: "No active employees found" });
      return;
    }

    // 2. Fetch existing attendance records in the range
    const [attendanceRows]: any = await dbPool.query(
      "SELECT employee_id, record_date FROM attendance WHERE record_date >= ? AND record_date <= ?",
      [start, end]
    );

    // Create a Set of existing employee_id|dateStr
    const existingSet = new Set<string>();
    for (const row of attendanceRows) {
      const dateStr = formatDateLocal(row.record_date);
      existingSet.add(`${row.employee_id}|${dateStr}`);
    }

    // 3. Fetch holidays in the range
    const [holidayRows]: any = await dbPool.query(
      "SELECT date FROM holidays WHERE date >= ? AND date <= ?",
      [start, end]
    );
    const holidaySet = new Set<string>();
    for (const h of holidayRows) {
      const dateStr = formatDateLocal(h.date);
      holidaySet.add(dateStr);
    }

    // 4. Generate all dates in the range
    const dates: string[] = [];
    const current = new Date(start);
    const endDate = new Date(end);
    while (current <= endDate) {
      dates.push(`${current.getFullYear()}-${String(current.getMonth() + 1).padStart(2, '0')}-${String(current.getDate()).padStart(2, '0')}`);
      current.setDate(current.getDate() + 1);
    }

    // 5. Build values to insert
    const insertValues: any[] = [];
    for (const dateStr of dates) {
      // Determine day_type
      let dayType = 'weekday';
      const jsDate = new Date(dateStr);
      if (jsDate.getDay() === 0) dayType = 'sunday';
      else if (jsDate.getDay() === 6) dayType = 'saturday';
      
      if (holidaySet.has(dateStr)) {
        dayType = 'holiday';
      }

      for (const emp of employees) {
        const key = `${emp.id}|${dateStr}`;
        if (!existingSet.has(key)) {
          insertValues.push([
            emp.id,
            dateStr,
            null,
            null,
            'absent',
            0,
            0,
            0,
            0,
            dayType,
            0,
            0
          ]);
        }
      }
    }

    if (insertValues.length > 0) {
      await dbPool.query(
        `INSERT INTO attendance (employee_id, record_date, clock_in, clock_out, status, ot_hours, ot_amount, late_minutes, early_minutes, day_type, early_ot_hours, evening_ot_hours)
         VALUES ?`,
        [insertValues]
      );
    }

    res.json({ createdCount: insertValues.length, message: `Successfully generated ${insertValues.length} missing records` });
  } catch (error) {
    console.error("Generate Missing Records error:", error);
    res.status(500).json({ error: "Internal server error" });
  }
};


export const getAttendanceMonthSummary = async (req: Request, res: Response): Promise<void> => {
  const { month } = req.params; // Format: YYYY-MM
  try {
    const [rows] = await dbPool.query(`
      SELECT employee_id, SUM(ot_amount) as total_ot_amount, SUM(ot_hours) as total_ot_hours, SUM(late_minutes) as total_late_minutes
      FROM attendance
      WHERE DATE_FORMAT(record_date, '%Y-%m') = ?
      GROUP BY employee_id
    `, [month]);
    res.json(rows);
  } catch (error) {
    console.error("Month Summary error:", error);
    res.status(500).json({ error: "Internal server error" });
  }
};

/**
 * Manually update a single attendance record's clock_in or clock_out.
 * Used when an employee has a blank punch that needs to be filled in manually.
 */
export const updateAttendanceRecord = async (req: Request, res: Response): Promise<void> => {
  const { id } = req.params;
  const { clock_in, clock_out } = req.body;

  try {
    // Fetch current record
    const [rows]: any = await dbPool.query("SELECT * FROM attendance WHERE id = ?", [id]);
    if (rows.length === 0) {
      res.status(404).json({ error: "Attendance record not found" });
      return;
    }

    const record = rows[0];
    const newClockIn = clock_in !== undefined ? (clock_in || null) : record.clock_in;
    const newClockOut = clock_out !== undefined ? (clock_out || null) : record.clock_out;

    let dateStr = "";
    if (typeof record.record_date === 'string') {
      dateStr = record.record_date.substring(0, 10);
    } else {
      const d = new Date(record.record_date);
      dateStr = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    }

    let dayType = 'weekday';
    const jsDate = new Date(dateStr);
    if (jsDate.getDay() === 0) dayType = 'sunday';
    else if (jsDate.getDay() === 6) dayType = 'saturday';

    const [holidays]: any = await dbPool.query("SELECT id FROM holidays WHERE date = ?", [dateStr]);
    if (holidays.length > 0) {
      dayType = 'holiday';
    }

    let targetShiftCol = "e.shift_id";
    if (dayType === "saturday") targetShiftCol = "COALESCE(e.saturday_shift_id, e.shift_id)";
    if (dayType === "sunday") targetShiftCol = "COALESCE(e.sunday_shift_id, e.shift_id)";

    // Fetch employee and shift details (always use main shift_id — Saturday fields are within the same shift record)
    const [empRows]: any = await dbPool.query(`
      SELECT e.ot_enabled, e.early_ot_enabled, e.evening_ot_enabled, e.shift_id,
             s.id as active_shift_id, s.on_duty_time, s.off_duty_time, s.late_grace_minutes, s.early_leave_grace_minutes,
             s.ot_eligible, s.early_ot_start_time, s.evening_ot_start_time,
             s.weekend_entire_ot, s.holiday_entire_ot, s.weekend_ot_multiplier, s.holiday_ot_multiplier, s.sunday_ot_multiplier, s.normal_ot_rate,
             s.saturday_on_duty_time, s.saturday_off_duty_time,
             s.saturday_late_grace_minutes, s.saturday_early_leave_grace_minutes,
             s.saturday_early_ot_start_time, s.saturday_evening_ot_start_time
      FROM employees e
      LEFT JOIN shifts s ON s.id = e.shift_id
      WHERE e.id = ?
    `, [record.employee_id]);

    if (empRows.length === 0) {
      res.status(404).json({ error: "Employee not found" });
      return;
    }
    const empData = empRows[0];
    if (!empData.shift_id) {
      res.status(400).json({ error: "Employee has no assigned shift. Cannot calculate dynamic attendance rules." });
      return;
    }

    const shiftOtEligible = empData.ot_eligible === 1;
    const earlyOtEnabledForEmp = empData.early_ot_enabled === 1 && shiftOtEligible;
    const eveningOtEnabledForEmp = empData.evening_ot_enabled === 1 && shiftOtEligible;
    const isSaturday = dayType === 'saturday';
    const isSundayOrHoliday = dayType === 'sunday' || dayType === 'holiday';
    const isHoliday = dayType === 'holiday';

    // Recalculate OT, late, early using Saturday-specific fields where applicable
    const shiftStartMinutes = isSaturday && empData.saturday_on_duty_time
      ? timeStringToMinutes(empData.saturday_on_duty_time)
      : timeStringToMinutes(empData.on_duty_time);
    const shiftEndMinutes = isSaturday && empData.saturday_off_duty_time
      ? timeStringToMinutes(empData.saturday_off_duty_time)
      : timeStringToMinutes(empData.off_duty_time);
    const lateGrace = isSaturday
      ? (empData.saturday_late_grace_minutes ?? empData.late_grace_minutes ?? 0)
      : (empData.late_grace_minutes ?? 0);
    const earlyLeaveGrace = isSaturday
      ? (empData.saturday_early_leave_grace_minutes ?? empData.early_leave_grace_minutes ?? 0)
      : (empData.early_leave_grace_minutes ?? 0);
    const morningOtTrigger = isSaturday
      ? (empData.saturday_early_ot_start_time ? timeStringToMinutes(empData.saturday_early_ot_start_time) : shiftStartMinutes)
      : (empData.early_ot_start_time ? timeStringToMinutes(empData.early_ot_start_time) : shiftStartMinutes);
    const eveningOtTrigger = isSaturday
      ? (empData.saturday_evening_ot_start_time ? timeStringToMinutes(empData.saturday_evening_ot_start_time) : shiftEndMinutes)
      : (empData.evening_ot_start_time ? timeStringToMinutes(empData.evening_ot_start_time) : shiftEndMinutes);

    const inMinutes  = newClockIn  ? timeStringToMinutes(newClockIn)  : null;
    const outMinutes = newClockOut ? timeStringToMinutes(newClockOut) : null;

    let earlyOtMinutes = 0;
    let eveningOtMinutes = 0;
    let lateMinutes    = 0;
    let earlyMinutes   = 0;

    if (isSundayOrHoliday) {
      // Sunday and Holiday: all hours = OT, no shift rules, no late/early penalties
      if (inMinutes !== null && outMinutes !== null && outMinutes > inMinutes) {
        eveningOtMinutes = outMinutes - inMinutes;
      }
    } else {
      // Weekday or Saturday: use shift-based timing (already resolved per day type above)
      if (inMinutes !== null) {
        if (earlyOtEnabledForEmp && inMinutes < morningOtTrigger) {
          earlyOtMinutes = morningOtTrigger - inMinutes;
        }
        if (inMinutes > (shiftStartMinutes + lateGrace)) {
          lateMinutes = (inMinutes - shiftStartMinutes) - lateGrace;
        }
      }
      if (outMinutes !== null) {
        if (eveningOtEnabledForEmp && outMinutes > eveningOtTrigger) {
          eveningOtMinutes = outMinutes - eveningOtTrigger;
        }
        if (outMinutes < (shiftEndMinutes - earlyLeaveGrace)) {
          earlyMinutes = shiftEndMinutes - outMinutes;
        }
      }
    }

    const [leaveRows]: any = await dbPool.query(`
      SELECT type FROM leave_requests
      WHERE employee_id = ? 
        AND status = 'approved'
        AND type IN ('Half Day', 'Full Day')
        AND ? BETWEEN start_date AND end_date
    `, [record.employee_id, dateStr]);
    
    if (leaveRows.length > 0) {
      lateMinutes = 0;
      earlyMinutes = 0;
    }

    const totalOtMinutes = earlyOtMinutes + eveningOtMinutes;
    const earlyOtHours = (earlyOtMinutes / 60);
    const eveningOtHours = (eveningOtMinutes / 60);
    const otHours = (totalOtMinutes / 60);

    let multiplier = 1.0;
    if (isHoliday) multiplier = parseFloat(empData.holiday_ot_multiplier) || 2.0;
    else if (dayType === 'sunday') multiplier = parseFloat(empData.sunday_ot_multiplier) || 2.0;
    else if (isSaturday) multiplier = parseFloat(empData.weekend_ot_multiplier) || 1.0;
    
    const otRate = parseFloat(empData.normal_ot_rate) || 200;
    const finalRate = otRate * multiplier;
    const otAmount = (otHours * finalRate);
    const status = (newClockIn || newClockOut) ? "present" : "absent";

    await dbPool.query(
      `UPDATE attendance 
       SET clock_in = ?, clock_out = ?, status = ?, ot_hours = ?, ot_amount = ?, late_minutes = ?, early_minutes = ?, day_type = ?, early_ot_hours = ?, evening_ot_hours = ?
       WHERE id = ?`,
      [newClockIn, newClockOut, status, otHours.toFixed(2), otAmount.toFixed(2), lateMinutes, earlyMinutes, dayType, earlyOtHours.toFixed(2), eveningOtHours.toFixed(2), id]
    );

    // Update OT records for payroll
    const monthKey = dateStr.substring(0, 7);

    const [sumRows]: any = await dbPool.query(
      "SELECT SUM(ot_amount) as total_ot FROM attendance WHERE employee_id = ? AND DATE_FORMAT(record_date, '%Y-%m') = ?",
      [record.employee_id, monthKey]
    );
    const totalOt = sumRows[0]?.total_ot || 0;

    await dbPool.query(
      `INSERT INTO ot_records (employee_id, month_key, amount) 
       VALUES (?, ?, ?) 
       ON DUPLICATE KEY UPDATE amount = ?`,
      [record.employee_id, monthKey, totalOt, totalOt]
    );

    res.json({ success: true, message: "Attendance record updated successfully" });
  } catch (error) {
    console.error("Update Attendance Record error:", error);
    res.status(500).json({ error: "Internal server error" });
  }
};

/**
 * Process raw checkinout device logs into attendance records for a specific date.
 * Called from the frontend to trigger real-time sync from device data.
 */
export const processFromDevice = async (req: Request, res: Response): Promise<void> => {
  const { date } = req.body;

  try {
    const result = await processCheckinoutToAttendance(date || undefined);
    res.json({ 
      success: true, 
      message: `Processed ${result.processed} attendance records from device logs`,
      ...result 
    });
  } catch (error) {
    console.error("Process From Device error:", error);
    res.status(500).json({ error: "Internal server error" });
  }
};

/** Helper: Convert TIME string "HH:MM:SS" or "HH:MM" to total minutes */
function timeStringToMinutes(timeStr: string): number {
  const parts = String(timeStr).split(':');
  return parseInt(parts[0], 10) * 60 + parseInt(parts[1], 10);
}

export const clearJuneAttendance = async (req: Request, res: Response): Promise<void> => {
  try {
    const [result]: any = await dbPool.query("DELETE FROM attendance WHERE MONTH(record_date) = 6");
    res.json({ message: "Cleared", affected: result.affectedRows });
  } catch (error) {
    res.status(500).json({ error: String(error) });
  }
};
