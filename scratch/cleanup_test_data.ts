import mysql from 'mysql2/promise';
import dotenv from 'dotenv';
import path from 'path';

dotenv.config({ path: path.join(__dirname, '../.env') });

async function cleanup() {
  const conn = await mysql.createConnection({
    host: process.env.DB_HOST || 'localhost',
    port: Number(process.env.DB_PORT) || 3306,
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || 'root',
    database: process.env.DB_NAME || 'flint_hr',
  });

  await conn.query("DELETE FROM attendance WHERE employee_id = 'EID9999'");
  await conn.query("DELETE FROM ot_records WHERE employee_id = 'EID9999'");
  await conn.query("DELETE FROM employees WHERE id = 'EID9999'");
  await conn.query("DELETE FROM shifts WHERE name = 'E2E Test Shift'");
  await conn.end();
  console.log('Test data cleaned up successfully.');
}

cleanup();
