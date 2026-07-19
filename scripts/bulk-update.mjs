import mysql from 'mysql2/promise';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config({ path: path.join(__dirname, '../.env') });

async function bulkUpdateShifts() {
  const connection = await mysql.createConnection({
    host: process.env.DB_HOST || 'localhost',
    port: Number(process.env.DB_PORT) || 3306,
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || 'root',
    database: process.env.DB_NAME || 'flint_hr',
  });

  try {
    // Find "normal" shift
    const [normalShifts] = await connection.query("SELECT id, name FROM shifts WHERE LOWER(name) LIKE '%normal%'");
    if (normalShifts.length === 0) {
      console.error("❌ Could not find a shift matching 'normal'");
      process.exit(1);
    }
    const normalShiftId = normalShifts[0].id;
    console.log(`✅ Found Normal Shift: ${normalShifts[0].name} (ID: ${normalShiftId})`);

    // Find "saturday" shift
    const [satShifts] = await connection.query("SELECT id, name FROM shifts WHERE LOWER(name) LIKE '%saturday%'");
    if (satShifts.length === 0) {
      console.error("❌ Could not find a shift matching 'saturday'");
      process.exit(1);
    }
    const satShiftId = satShifts[0].id;
    console.log(`✅ Found Saturday Shift: ${satShifts[0].name} (ID: ${satShiftId})`);

    // Perform bulk update
    const [result] = await connection.query(`
      UPDATE employees 
      SET shift_id = ?, saturday_shift_id = ?, sunday_shift_id = NULL
    `, [normalShiftId, satShiftId]);

    console.log(`✅ Successfully updated ${result.affectedRows} employees!`);

  } catch (error) {
    console.error("❌ Database Error:", error);
  } finally {
    await connection.end();
  }
}

bulkUpdateShifts();
