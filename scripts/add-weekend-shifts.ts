import mysql from 'mysql2/promise';
import dotenv from 'dotenv';
import path from 'path';

dotenv.config({ path: path.join(__dirname, '../.env') });

async function addWeekendShifts() {
  const connection = await mysql.createConnection({
    host: process.env.DB_HOST || 'localhost',
    port: Number(process.env.DB_PORT) || 3306,
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || 'root',
    database: process.env.DB_NAME || 'flint_hr',
  });

  const queries = [
    "ALTER TABLE employees ADD COLUMN saturday_shift_id INT NULL",
    "ALTER TABLE employees ADD FOREIGN KEY (saturday_shift_id) REFERENCES shifts(id) ON DELETE SET NULL",
    "ALTER TABLE employees ADD COLUMN sunday_shift_id INT NULL",
    "ALTER TABLE employees ADD FOREIGN KEY (sunday_shift_id) REFERENCES shifts(id) ON DELETE SET NULL",
  ];

  for (const q of queries) {
    try {
      await connection.execute(q);
      console.log(`✅ Success: ${q.substring(0, 50)}...`);
    } catch (e: any) {
      if (e?.code === 'ER_DUP_FIELDNAME' || e?.code === 'ER_DUP_KEY' || e?.code === 'ER_FK_DUP_NAME' || e.message.includes('Duplicate')) {
        console.log(`⏭  Already exists: ${q.substring(0, 50)}...`);
      } else {
        console.error(`❌ Error on: ${q.substring(0,50)}`, e.message);
      }
    }
  }

  await connection.end();
  console.log('\n✅ Weekend shift columns added.');
}

addWeekendShifts();
