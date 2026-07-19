import mysql from 'mysql2/promise';
import dotenv from 'dotenv';
import path from 'path';

dotenv.config({ path: path.join(__dirname, '../../.env') });

const main = async () => {
  const conn = await mysql.createConnection({
    host: process.env.DB_HOST || 'localhost',
    port: Number(process.env.DB_PORT) || 3306,
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || 'root',
    database: process.env.DB_NAME || 'flint_hr'
  });
  
  const [cols] = await conn.query('DESCRIBE salary_approvals');
  console.log((cols as any[]).map(c => c.Field));
  await conn.end();
};

main().catch(console.error);
