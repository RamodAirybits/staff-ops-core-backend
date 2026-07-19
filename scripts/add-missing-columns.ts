import mysql from 'mysql2/promise';
import dotenv from 'dotenv';
import path from 'path';

dotenv.config({ path: path.join(__dirname, '../.env') });

async function addMissingColumns() {
  const connection = await mysql.createConnection({
    host: process.env.DB_HOST || 'localhost',
    port: Number(process.env.DB_PORT) || 3306,
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || 'root',
    database: process.env.DB_NAME || 'flint_hr',
  });

  const alterations = [
    // attendance table - missing OT detail columns
    "ALTER TABLE attendance ADD COLUMN early_ot_hours DECIMAL(10,2) DEFAULT 0",
    "ALTER TABLE attendance ADD COLUMN evening_ot_hours DECIMAL(10,2) DEFAULT 0",
    // employees table - OT and shift flags (in case running on old DB)
    "ALTER TABLE employees ADD COLUMN ot_enabled TINYINT(1) NOT NULL DEFAULT 1",
    "ALTER TABLE employees ADD COLUMN early_ot_enabled TINYINT(1) NOT NULL DEFAULT 1",
    "ALTER TABLE employees ADD COLUMN evening_ot_enabled TINYINT(1) NOT NULL DEFAULT 1",
    "ALTER TABLE employees ADD COLUMN epf_enabled TINYINT(1) NOT NULL DEFAULT 1",
    "ALTER TABLE employees ADD COLUMN epf_no VARCHAR(100) NULL",
    "ALTER TABLE employees ADD COLUMN etf_no VARCHAR(100) NULL",
    "ALTER TABLE employees ADD COLUMN shift_id INT NULL",
    // salary_approvals table - no_pay_amount
    "ALTER TABLE salary_approvals ADD COLUMN no_pay_amount DECIMAL(15,2) DEFAULT 0",
    // deductions table - no_pay_amount
    "ALTER TABLE deductions ADD COLUMN no_pay_amount DECIMAL(15,2) DEFAULT 0",
    // deductions table - late deduction columns
    "ALTER TABLE deductions ADD COLUMN late_minutes DECIMAL(10,2) DEFAULT 0",
    "ALTER TABLE deductions ADD COLUMN late_deduction DECIMAL(15,2) DEFAULT 0",
    "ALTER TABLE deductions ADD COLUMN waive_late TINYINT(1) NOT NULL DEFAULT 0",
  ];

  for (const q of alterations) {
    try {
      await connection.execute(q);
      const col = q.match(/ADD COLUMN (\w+)/)?.[1];
      console.log(`✅ Added: ${col}`);
    } catch (e: any) {
      if (e?.code === 'ER_DUP_FIELDNAME') {
        const col = q.match(/ADD COLUMN (\w+)/)?.[1];
        console.log(`⏭  Already exists: ${col}`);
      } else {
        console.error(`❌ Error on: ${q.substring(0,60)}`, e.message);
      }
    }
  }

  // Add FK for shift_id if not already set
  try {
    await connection.execute(
      "ALTER TABLE employees ADD FOREIGN KEY (shift_id) REFERENCES shifts(id) ON DELETE SET NULL"
    );
    console.log('✅ Added FK: employees.shift_id → shifts.id');
  } catch (e: any) {
    if (e?.code === 'ER_DUP_KEY' || e?.message?.includes('Duplicate') || e?.message?.includes('already exists') || e?.code === 'ER_FK_DUP_NAME') {
      console.log('⏭  FK already exists.');
    } else {
      console.warn('⚠️  FK warning:', e.message);
    }
  }

  await connection.end();
  console.log('\n✅ All column migrations complete.');
}

addMissingColumns();
