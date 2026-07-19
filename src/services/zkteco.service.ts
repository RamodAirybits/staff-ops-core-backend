import ZKLib from "node-zklib";
import { dbPool } from "../config/database";

export class ZKtecoService {
  private ip: string;
  private port: number;
  private zkInstance: any;

  constructor(ip: string, port: number = 4370) {
    this.ip = ip;
    this.port = port;
    this.zkInstance = new ZKLib(ip, port, 10000, 4000);
  }

  public async connect(): Promise<boolean> {
    try {
      await this.zkInstance.createSocket();
      return true;
    } catch (e) {
      console.error(`[ZKtecoService] Connection failed to ${this.ip}:${this.port}`, e);
      return false;
    }
  }

  public async disconnect(): Promise<void> {
    try {
      await this.zkInstance.disconnect();
    } catch (e) {
      console.error(`[ZKtecoService] Disconnect error:`, e);
    }
  }

  public async getInfo() {
    try {
      const users = await this.zkInstance.getUsers();
      const logs = await this.zkInstance.getAttendances();
      return {
        userCount: users.data?.length || 0,
        logCount: logs.data?.length || 0,
      };
    } catch (e) {
      console.error(`[ZKtecoService] getInfo error:`, e);
      return null;
    }
  }

  public async getUsers() {
    try {
      const users = await this.zkInstance.getUsers();
      return users.data || [];
    } catch (e) {
      console.error(`[ZKtecoService] getUsers error:`, e);
      return [];
    }
  }

  public async getAttendances() {
    try {
      const logs = await this.zkInstance.getAttendances();
      return logs.data || [];
    } catch (e) {
      console.error(`[ZKtecoService] getAttendances error:`, e);
      return [];
    }
  }
}

/**
 * Process raw checkinout punches into daily attendance records.
 * For each employee on each date:
 *   - Earliest punch = clock_in
 *   - Latest punch = clock_out (only if different from clock_in)
 * Then calculates OT, late minutes, early minutes based on shift (08:30 - 17:30).
 * Upserts into the `attendance` table.
 */
export const processCheckinoutToAttendance = async (targetDate?: string) => {
  const connection = await dbPool.getConnection();
  try {
    await connection.beginTransaction();

    // Build date filter — if no date given, process all dates that have checkinout entries
    let dateFilter = "";
    const params: string[] = [];
    if (targetDate) {
      dateFilter = "WHERE DATE(c.check_time) = ?";
      params.push(targetDate);
    }

    const [rows]: any = await connection.query(`
      SELECT 
        c.employee_id,
        DATE(c.check_time) as record_date,
        MIN(CASE WHEN TIME(c.check_time) < '13:30:00' THEN TIME(c.check_time) END) as first_punch_am,
        MAX(CASE WHEN TIME(c.check_time) >= '13:30:00' THEN TIME(c.check_time) END) as last_punch_pm,
        MIN(TIME(c.check_time)) as raw_first_punch,
        MAX(TIME(c.check_time)) as raw_last_punch,
        COUNT(*) as punch_count
      FROM checkinout c
      ${dateFilter}
      GROUP BY c.employee_id, DATE(c.check_time)
    `, params);

    let processedCount = 0;
    const updatedMonths = new Set<string>();

    // Fetch holidays
    const [holidayRows]: any = await connection.query("SELECT date FROM holidays");
    const holidayDates = new Set(holidayRows.map((row: any) => {
      const d = row.date;
      if (typeof d === 'string') return d.substring(0, 10);
      if (d instanceof Date) return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
      return '';
    }));

    for (const row of rows) {
      const employeeId = row.employee_id;
      const recordDate = row.record_date;

      // MySQL returns a Date object representing LOCAL midnight for DATE() columns.
      // E.g., '2026-06-26' becomes a JS Date at 2026-06-26 00:00:00 local time.
      // Calling toISOString() on this will convert it to UTC (e.g., 2026-06-25T18:30:00.000Z),
      // which shifts the date backwards by 1 day! We MUST use local getters.
      let dateStr = "";
      if (typeof recordDate === 'string') {
        dateStr = recordDate.substring(0, 10);
      } else if (recordDate instanceof Date) {
        dateStr = `${recordDate.getFullYear()}-${String(recordDate.getMonth() + 1).padStart(2, '0')}-${String(recordDate.getDate()).padStart(2, '0')}`;
      }

      // Determine day of week from the date string directly (no timezone shift)
      // Parse as UTC explicitly to avoid local timezone offset
      const [yyyy, mm, dd] = dateStr.split('-').map(Number);
      const utcDate = new Date(Date.UTC(yyyy, mm - 1, dd));
      const dayOfWeek = utcDate.getUTCDay(); // 0=Sunday, 6=Saturday

      let dayType = 'weekday';
      if (dayOfWeek === 0) dayType = 'sunday';
      else if (dayOfWeek === 6) dayType = 'saturday';
      
      if (holidayDates.has(dateStr)) dayType = 'holiday';

      const isSundayOrHoliday = dayType === 'sunday' || dayType === 'holiday';

      const [empRows]: any = await connection.query(`
        SELECT e.ot_enabled, e.early_ot_enabled, e.evening_ot_enabled, e.category,
               e.shift_id, e.saturday_shift_id,
               s.id as active_shift_id, s.on_duty_time, s.off_duty_time,
               s.late_grace_minutes, s.early_leave_grace_minutes,
               s.ot_eligible, s.early_ot_start_time, s.evening_ot_start_time,
               s.weekend_entire_ot, s.holiday_entire_ot,
               s.weekend_ot_multiplier, s.holiday_ot_multiplier, s.sunday_ot_multiplier, s.normal_ot_rate,
               s.saturday_on_duty_time, s.saturday_off_duty_time,
               s.saturday_late_grace_minutes, s.saturday_early_leave_grace_minutes,
               s.saturday_early_ot_start_time, s.saturday_evening_ot_start_time
        FROM employees e
        LEFT JOIN shifts s ON s.id = e.shift_id
        WHERE e.id = ?
      `, [employeeId]);

      const [leaveRows]: any = await connection.query(`
        SELECT type FROM leave_requests
        WHERE employee_id = ? 
          AND status = 'approved'
          AND type IN ('Half Day', 'Full Day')
          AND ? BETWEEN start_date AND end_date
      `, [employeeId, dateStr]);
      
      const hasValidLeave = leaveRows.length > 0;

      if (empRows.length === 0) continue;
      const empData = empRows[0];
      if ((empData.category || 'office') !== 'office') continue;

      // ============================================================
      // SUNDAY & HOLIDAY — Special no-shift category
      // No 1:30 PM rule. No shift required. All hours = OT.
      // ============================================================
      if (isSundayOrHoliday) {
        const [existing]: any = await connection.query(
          "SELECT id, clock_in, clock_out FROM attendance WHERE employee_id = ? AND record_date = ?",
          [employeeId, dateStr]
        );
        const existingRow = existing.length > 0 ? existing[0] : null;

        let clockIn  = row.raw_first_punch || null;
        let clockOut = row.raw_last_punch  || null;

        // If there's only one punch time (min == max), determine if it's IN or OUT based on 1:30 PM
        if (clockIn !== null && clockIn === clockOut) {
          if (timeToMinutes(String(clockIn)) < 13 * 60 + 30) {
            clockOut = null; // Morning -> IN
          } else {
            clockOut = clockIn;
            clockIn = null; // Afternoon -> OUT
          }
        }

        const clockInFormatted  = clockIn  ? String(clockIn).substring(0, 5)  : null;
        const clockOutFormatted = clockOut ? String(clockOut).substring(0, 5) : null;

        const finalClockIn = (existingRow && existingRow.clock_in !== null) ? existingRow.clock_in : clockInFormatted;
        const finalClockOut = (existingRow && existingRow.clock_out !== null) ? existingRow.clock_out : clockOutFormatted;

        const inMinutes  = finalClockIn  ? timeToMinutes(String(finalClockIn))  : null;
        const outMinutes = finalClockOut ? timeToMinutes(String(finalClockOut)) : null;

        // All hours worked = OT
        const totalOtMinutes = (inMinutes !== null && outMinutes !== null && outMinutes > inMinutes)
          ? outMinutes - inMinutes : 0;
        const otHours = totalOtMinutes / 60;

        // Sunday uses sunday_ot_multiplier; Holiday uses holiday_ot_multiplier
        const multiplier = dayType === 'holiday'
          ? (parseFloat(empData.holiday_ot_multiplier) || 2.0)
          : (parseFloat(empData.sunday_ot_multiplier) || 2.0);
        const otRate   = parseFloat(empData.normal_ot_rate) || 200;
        const otAmount = otHours * otRate * multiplier;

        if (existingRow) {
          await connection.query(
            `UPDATE attendance SET clock_in = ?, clock_out = ?, status = 'present', ot_hours = ?, ot_amount = ?,
             late_minutes = 0, early_minutes = 0, day_type = ?, early_ot_hours = 0, evening_ot_hours = ?
             WHERE id = ?`,
            [finalClockIn, finalClockOut, otHours.toFixed(2), otAmount.toFixed(2), dayType, otHours.toFixed(2), existingRow.id]
          );
        } else {
          await connection.query(
            `INSERT INTO attendance (employee_id, record_date, clock_in, clock_out, status, ot_hours, ot_amount,
             late_minutes, early_minutes, day_type, early_ot_hours, evening_ot_hours)
             VALUES (?, ?, ?, ?, 'present', ?, ?, 0, 0, ?, 0, ?)`,
            [employeeId, dateStr, finalClockIn, finalClockOut, otHours.toFixed(2), otAmount.toFixed(2), dayType, otHours.toFixed(2)]
          );
        }

        processedCount++;
        updatedMonths.add(`${employeeId}|${dateStr.substring(0, 7)}`);
        continue; // skip weekday/Saturday logic below
      }

      // ============================================================
      // WEEKDAY & SATURDAY — Shift-based rules apply
      // ============================================================
      if (!empData.shift_id) {
        console.warn(`Employee ${employeeId} has no assigned shift. Skipping weekday attendance.`);
        continue;
      }

      const [existing]: any = await connection.query(
        "SELECT id, clock_in, clock_out FROM attendance WHERE employee_id = ? AND record_date = ?",
        [employeeId, dateStr]
      );
      const existingRow = existing.length > 0 ? existing[0] : null;

      const shiftOtEligible        = empData.ot_eligible === 1;
      const earlyOtEnabledForEmp   = empData.early_ot_enabled  === 1 && shiftOtEligible;
      const eveningOtEnabledForEmp = empData.evening_ot_enabled === 1 && shiftOtEligible;
      const generalOtEnabledForEmp = empData.ot_enabled === 1 && shiftOtEligible;
      const isSaturday = dayType === 'saturday';

      // Saturday uses raw first/last punch (no 1:30 PM split). Weekday uses the 1:30 PM boundary.
      let clockIn  = isSaturday ? (row.raw_first_punch || null) : (row.first_punch_am || null);
      let clockOut = isSaturday ? (row.raw_last_punch  || null) : (row.last_punch_pm  || null);

      // If there is only one punch (min == max), map it to IN or OUT by the 1:30 PM rule
      if (clockIn !== null && clockIn === clockOut) {
        if (timeToMinutes(String(clockIn)) < 13 * 60 + 30) {
          clockOut = null; // Morning -> treat as Clock In
        } else {
          clockOut = clockIn;
          clockIn = null; // Afternoon -> treat as Clock Out
        }
      }

      const clockInFormatted  = clockIn  ? String(clockIn).substring(0, 5)  : null;
      const clockOutFormatted = clockOut ? String(clockOut).substring(0, 5) : null;

      const finalClockIn = (existingRow && existingRow.clock_in !== null) ? existingRow.clock_in : clockInFormatted;
      const finalClockOut = (existingRow && existingRow.clock_out !== null) ? existingRow.clock_out : clockOutFormatted;

      // ── Pick the correct timing fields based on day type ──────────────────────
      const shiftStartMinutes = isSaturday && empData.saturday_on_duty_time
        ? timeToMinutes(empData.saturday_on_duty_time)
        : timeToMinutes(empData.on_duty_time);

      const shiftEndMinutes = isSaturday && empData.saturday_off_duty_time
        ? timeToMinutes(empData.saturday_off_duty_time)
        : timeToMinutes(empData.off_duty_time);

      const lateGrace = isSaturday
        ? (empData.saturday_late_grace_minutes ?? empData.late_grace_minutes ?? 0)
        : (empData.late_grace_minutes ?? 0);

      const earlyLeaveGrace = isSaturday
        ? (empData.saturday_early_leave_grace_minutes ?? empData.early_leave_grace_minutes ?? 0)
        : (empData.early_leave_grace_minutes ?? 0);

      const morningOtTrigger = isSaturday
        ? (empData.saturday_early_ot_start_time ? timeToMinutes(empData.saturday_early_ot_start_time) : shiftStartMinutes)
        : (empData.early_ot_start_time ? timeToMinutes(empData.early_ot_start_time) : shiftStartMinutes);

      const eveningOtTrigger = isSaturday
        ? (empData.saturday_evening_ot_start_time ? timeToMinutes(empData.saturday_evening_ot_start_time) : shiftEndMinutes)
        : (empData.evening_ot_start_time ? timeToMinutes(empData.evening_ot_start_time) : shiftEndMinutes);
      // ─────────────────────────────────────────────────────────────────────────

      const inMinutes  = finalClockIn  ? timeToMinutes(String(finalClockIn))  : null;
      const outMinutes = finalClockOut ? timeToMinutes(String(finalClockOut)) : null;

      let earlyOtMinutes   = 0;
      let eveningOtMinutes = 0;
      let lateMinutes      = 0;
      let earlyMinutes     = 0;

      // Standard shift-based OT calculation (works for both Weekday and Saturday)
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
      
      if (hasValidLeave) {
        lateMinutes = 0;
        earlyMinutes = 0;
      }

      const totalOtMinutes = earlyOtMinutes + eveningOtMinutes;
      const earlyOtHours   = earlyOtMinutes   / 60;
      const eveningOtHours = eveningOtMinutes / 60;
      const otHours        = totalOtMinutes   / 60;

      const multiplier = isSaturday ? (parseFloat(empData.weekend_ot_multiplier) || 1.0) : 1.0;
      const otRate     = parseFloat(empData.normal_ot_rate) || 200;
      const otAmount   = otHours * otRate * multiplier;

      if (existingRow) {
        await connection.query(
          `UPDATE attendance SET clock_in = ?, clock_out = ?, status = 'present', ot_hours = ?, ot_amount = ?,
           late_minutes = ?, early_minutes = ?, day_type = ?, early_ot_hours = ?, evening_ot_hours = ?
           WHERE id = ?`,
          [finalClockIn, finalClockOut, otHours.toFixed(2), otAmount.toFixed(2), lateMinutes, earlyMinutes, dayType, earlyOtHours.toFixed(2), eveningOtHours.toFixed(2), existingRow.id]
        );
      } else {
        await connection.query(
          `INSERT INTO attendance (employee_id, record_date, clock_in, clock_out, status, ot_hours, ot_amount,
           late_minutes, early_minutes, day_type, early_ot_hours, evening_ot_hours)
           VALUES (?, ?, ?, ?, 'present', ?, ?, ?, ?, ?, ?, ?)`,
          [employeeId, dateStr, finalClockIn, finalClockOut, otHours.toFixed(2), otAmount.toFixed(2), lateMinutes, earlyMinutes, dayType, earlyOtHours.toFixed(2), eveningOtHours.toFixed(2)]
        );
      }

      processedCount++;
      updatedMonths.add(`${employeeId}|${dateStr.substring(0, 7)}`);
    }

    // Update OT Records for payroll integration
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
    console.log(`[processCheckinoutToAttendance] Processed ${processedCount} attendance records`);
    return { processed: processedCount };
  } catch (e) {
    await connection.rollback();
    throw e;
  } finally {
    connection.release();
  }
};

/** Helper: Convert TIME string "HH:MM:SS" or "HH:MM" to total minutes */
function timeToMinutes(timeStr: string): number {
  const parts = timeStr.split(':');
  return parseInt(parts[0], 10) * 60 + parseInt(parts[1], 10);
}

export const syncLogsToDatabase = async (deviceId: number, ip: string, port: number) => {
  const service = new ZKtecoService(ip, port);
  const connected = await service.connect();
  if (!connected) throw new Error("Could not connect to biometric device");

  try {
    const logs = await service.getAttendances();
    if (!logs || logs.length === 0) return { synced: 0, attendanceProcessed: 0 };

    const connection = await dbPool.getConnection();
    let syncedCount = 0;
    const affectedDates = new Set<string>();

    try {
      await connection.beginTransaction();

      // Get mappings for all device UIDs to Employee IDs
      const [mappings]: any = await connection.query("SELECT employee_id, device_uid FROM biometric_users");
      const mappingDict: Record<string, string> = {};
      mappings.forEach((m: any) => {
        mappingDict[m.device_uid] = m.employee_id;
      });

      for (const log of logs) {
        const deviceUid = String(log.deviceUserId);
        const employeeId = mappingDict[deviceUid];
        if (!employeeId) continue; // Skip unmapped users

        const recordTime = new Date(log.recordTime);
        const formattedTime = `${recordTime.getFullYear()}-${String(recordTime.getMonth() + 1).padStart(2, '0')}-${String(recordTime.getDate()).padStart(2, '0')} ${String(recordTime.getHours()).padStart(2, '0')}:${String(recordTime.getMinutes()).padStart(2, '0')}:${String(recordTime.getSeconds()).padStart(2, '0')}`;
        const dateKey = formattedTime.substring(0, 10);
        affectedDates.add(dateKey);

        try {
          await connection.query(
            "INSERT IGNORE INTO checkinout (employee_id, check_time, check_type, sensor_id) VALUES (?, ?, ?, ?)",
            [employeeId, formattedTime, 'I', String(deviceId)]
          );
          syncedCount++;
        } catch (err: any) {
          if (err.code !== 'ER_DUP_ENTRY') throw err;
        }
      }

      await connection.commit();
    } catch (e) {
      await connection.rollback();
      throw e;
    } finally {
      connection.release();
    }

    // *** REAL-TIME ATTENDANCE: Process synced punches into attendance table ***
    let attendanceResult = { processed: 0 };
    for (const dateKey of affectedDates) {
      const result = await processCheckinoutToAttendance(dateKey);
      attendanceResult.processed += result.processed;
    }

    console.log(`[syncLogsToDatabase] Synced ${syncedCount} raw logs, processed ${attendanceResult.processed} attendance records`);
    return { synced: syncedCount, totalLogsProcessed: logs.length, attendanceProcessed: attendanceResult.processed };
  } finally {
    await service.disconnect();
  }
};
