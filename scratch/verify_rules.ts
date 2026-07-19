import mysql from 'mysql2/promise';
import dotenv from 'dotenv';
import path from 'path';

dotenv.config({ path: path.join(__dirname, '../../.env') });

const API_BASE = 'http://localhost:3500/api';

async function main() {
  console.log('Connecting to database...');
  const conn = await mysql.createConnection({
    host: process.env.DB_HOST || 'localhost',
    port: Number(process.env.DB_PORT) || 3306,
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || 'root',
    database: process.env.DB_NAME || 'flint_hr'
  });

  try {
    console.log('\n--- STEP 1: Verify / Create Shift ---');
    // Ensure we have a dynamic shift we can test with
    const [shifts]: any = await conn.query('SELECT * FROM shifts WHERE name = ?', ['E2E Test Shift']);
    let shiftId = null;

    if (shifts.length > 0) {
      shiftId = shifts[0].id;
      console.log(`Found existing test shift: ${shifts[0].name} (ID: ${shiftId})`);
    } else {
      console.log('Creating new dynamic test shift...');
      const response = await fetch(`${API_BASE}/shifts`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: 'E2E Test Shift',
          type: 'Full Day',
          category: 'Weekday',
          on_duty_time: '08:30:00',
          off_duty_time: '17:30:00',
          late_grace_minutes: 10,
          early_leave_grace_minutes: 15,
          ot_eligible: 1,
          early_ot_start_time: '08:00:00',
          evening_ot_start_time: '17:45:00',
          normal_ot_rate: 250.00,
          weekend_ot_multiplier: 1.5,
          holiday_ot_multiplier: 2.0,
          weekend_entire_ot: 1,
          holiday_entire_ot: 1
        })
      });

      if (!response.ok) {
        throw new Error(`Failed to create test shift: ${response.statusText}`);
      }
      const newShift: any = await response.json();
      shiftId = newShift.id;
      console.log(`Test shift created. ID: ${shiftId}`);
    }

    console.log('\n--- PRE-STEP: Clean up any leftover test data ---');
    await conn.query('DELETE FROM attendance WHERE employee_id = ?', ['EID9999']);
    await conn.query('DELETE FROM ot_records WHERE employee_id = ?', ['EID9999']);
    await conn.query('DELETE FROM employees WHERE id = ?', ['EID9999']);
    console.log('Pre-cleanup done.');

    console.log('\n--- STEP 2: Create Test Employee ---');
    console.log('Creating EID9999 test employee...');
    await conn.query(`
      INSERT INTO employees (id, name, nic, department, role, salary, join_date, status, company, category, shift_id, ot_enabled, early_ot_enabled, evening_ot_enabled)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `, ['EID9999', 'E2E Test Employee', 'E2E-NIC-9999', 'Engineering', 'Developer', 150000.00, '2026-01-01', 'active', 'TestCo', 'office', shiftId, 1, 1, 1]);
    console.log('Test employee EID9999 assigned to shift.');

    console.log('\n--- STEP 3: Test Upload Attendance ---');
    // Clear any existing attendance for EID9999 on 2026-06-25
    await conn.query('DELETE FROM attendance WHERE employee_id = ? AND record_date = ?', ['EID9999', '2026-06-25']);

    // Send punch times:
    // Clock in: 07:45 AM (Before early_ot_start_time = 08:00) => Early OT minutes: 08:00 - 07:45 = 15 mins (0.25 hrs)
    // Clock out: 18:30 PM (After evening_ot_start_time = 17:45) => Evening OT minutes: 18:30 - 17:45 = 45 mins (0.75 hrs)
    // Total OT: 15 + 45 = 60 mins (1 hr)
    // Rate: 250 * 1.0 (weekday) = 250 LKR
    // Late: Clock in is 07:45 <= 08:30 + 10 grace, so late = 0
    // Early leave: Clock out is 18:30 >= 17:30 - 15 grace, so early leave = 0
    console.log('Uploading attendance punch (Clock In: 07:45, Clock Out: 18:30)...');
    const uploadRes = await fetch(`${API_BASE}/attendance/upload`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        date: '2026-06-25',
        records: [
          {
            employeeId: 'EID9999',
            employeeName: 'E2E Test Employee',
            inTime: '07:45:00',
            outTime: '18:30:00'
          }
        ]
      })
    });

    if (!uploadRes.ok) {
      throw new Error(`Upload failed: ${uploadRes.statusText}`);
    }
    console.log('Attendance uploaded successfully.');

    // Query database to verify results
    const [attRows]: any = await conn.query('SELECT * FROM attendance WHERE employee_id = ? AND record_date = ?', ['EID9999', '2026-06-25']);
    if (attRows.length === 0) {
      throw new Error('Attendance row was not created!');
    }
    const att = attRows[0];
    console.log('Attendance Record in Database:');
    console.log(`- Day Type: ${att.day_type}`);
    console.log(`- Clock In: ${att.clock_in}, Clock Out: ${att.clock_out}`);
    console.log(`- OT Hours: ${att.ot_hours} (Expected: 1.00)`);
    console.log(`- OT Amount: ${att.ot_amount} (Expected: 250.00)`);
    console.log(`- Late Minutes: ${att.late_minutes} (Expected: 0)`);
    console.log(`- Early Leave Minutes: ${att.early_minutes} (Expected: 0)`);

    if (Number(att.ot_hours) !== 1.0 || Number(att.ot_amount) !== 250.0) {
      console.error('❌ OT calculation mismatch!');
    } else {
      console.log('✅ Upload OT calculations are correct.');
    }

    console.log('\n--- STEP 4: Test Manual Edit Attendance ---');
    // Change clock times manually:
    // Clock in: 08:50 AM => Late: 8:50 - 8:30 = 20 mins. (Grace is 10, so it's > 8:40, thus late = 20 mins)
    // Clock out: 17:10 PM => Early Leave: 17:30 - 17:10 = 20 mins. (Grace is 15, so it's < 17:15, thus early = 20 mins)
    // OT should be 0 because clock-in is 08:50 (> 08:00) and clock-out is 17:10 (< 17:45)
    console.log('Editing attendance record (Clock In: 08:50, Clock Out: 17:10)...');
    const editRes = await fetch(`${API_BASE}/attendance/record/${att.id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        clock_in: '08:50:00',
        clock_out: '17:10:00'
      })
    });

    if (!editRes.ok) {
      throw new Error(`Edit failed: ${editRes.statusText}`);
    }
    console.log('Attendance edited successfully.');

    // Query database to verify results
    const [attRows2]: any = await conn.query('SELECT * FROM attendance WHERE id = ?', [att.id]);
    const att2 = attRows2[0];
    console.log('Updated Attendance Record in Database:');
    console.log(`- Clock In: ${att2.clock_in}, Clock Out: ${att2.clock_out}`);
    console.log(`- OT Hours: ${att2.ot_hours} (Expected: 0.00)`);
    console.log(`- OT Amount: ${att2.ot_amount} (Expected: 0.00)`);
    console.log(`- Late Minutes: ${att2.late_minutes} (Expected: 20)`);
    console.log(`- Early Leave Minutes: ${att2.early_minutes} (Expected: 20)`);

    if (Number(att2.late_minutes) !== 20 || Number(att2.early_minutes) !== 20 || Number(att2.ot_amount) !== 0.0) {
      console.error('❌ Edit calculations mismatch!');
    } else {
      console.log('✅ Edit calculations are correct.');
    }

    // Clean up EID9999 records so database remains clean
    console.log('\n--- STEP 5: Cleaning Up ---');
    await conn.query('DELETE FROM attendance WHERE employee_id = ?', ['EID9999']);
    await conn.query('DELETE FROM employees WHERE id = ?', ['EID9999']);
    await conn.query('DELETE FROM shifts WHERE name = ?', ['E2E Test Shift']);
    console.log('Cleanup completed successfully.');

  } catch (error) {
    console.error('❌ E2E Verification failed:', error);
  } finally {
    await conn.end();
  }
}

main();
