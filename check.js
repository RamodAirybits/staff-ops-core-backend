import { dbPool } from './src/config/database.js'; // wait, it's ts

// Instead let's write a standard mysql2 script
import mysql from 'mysql2/promise';
import 'dotenv/config';

async function run() {
  const conn = await mysql.createConnection({
    host: process.env.DB_HOST || '127.0.0.1',
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    database: process.env.DB_NAME || 'flint_db'
  });
  
  const [rows] = await conn.query("SELECT * FROM tbl_deductions");
  console.log("tbl_deductions:", rows);
  
  process.exit(0);
}

run().catch(console.error);
