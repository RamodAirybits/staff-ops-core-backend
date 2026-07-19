import mysql from "mysql2/promise";
import dotenv from "dotenv";
import path from "path";

dotenv.config({ path: path.join(__dirname, "../.env") });

async function setup() {
  console.log("Connecting to database:", process.env.DB_NAME);
  const connection = await mysql.createConnection({
    host: process.env.DB_HOST || "localhost",
    port: Number(process.env.DB_PORT) || 3306,
    user: process.env.DB_USER || "root",
    password: process.env.DB_PASSWORD || "root",
    database: process.env.DB_NAME || "flint_hr",
  });

  try {
    console.log("Creating assets table...");
    await connection.execute(`
      CREATE TABLE IF NOT EXISTS assets (
          id INT AUTO_INCREMENT PRIMARY KEY,
          name VARCHAR(255) NOT NULL,
          category VARCHAR(100) NOT NULL,
          value DECIMAL(15, 2) DEFAULT 0,
          assigned_type VARCHAR(50) DEFAULT 'unassigned', -- 'employee', 'department', 'unassigned'
          employee_id VARCHAR(50) NULL,
          department VARCHAR(100) NULL,
          status VARCHAR(50) DEFAULT 'available', -- 'in-use', 'available'
          created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
          FOREIGN KEY (employee_id) REFERENCES employees(id) ON DELETE SET NULL
      )
    `);
    console.log("Assets table created successfully.");
  } catch (error) {
    console.error("Error setting up assets table:", error);
  } finally {
    await connection.end();
  }
}

setup();
