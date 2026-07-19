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
    console.log("Creating attendance table...");
    await connection.execute(`
      CREATE TABLE IF NOT EXISTS attendance (
          id INT AUTO_INCREMENT PRIMARY KEY,
          employee_id VARCHAR(50),
          record_date DATE NOT NULL,
          clock_in TIME,
          clock_out TIME,
          status VARCHAR(50) DEFAULT 'absent',
          ot_hours DECIMAL(10,2) DEFAULT 0,
          ot_amount DECIMAL(15,2) DEFAULT 0,
          late_minutes INT DEFAULT 0,
          early_minutes INT DEFAULT 0,
          created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
          FOREIGN KEY (employee_id) REFERENCES employees(id) ON DELETE CASCADE,
          UNIQUE(employee_id, record_date)
      )
    `);

    console.log("Creating leave_allocations table...");
    await connection.execute(`
      CREATE TABLE IF NOT EXISTS leave_allocations (
          id INT AUTO_INCREMENT PRIMARY KEY,
          employee_id VARCHAR(50),
          year INT NOT NULL,
          annual_leaves DECIMAL(5,1) DEFAULT 0,
          sick_leaves DECIMAL(5,1) DEFAULT 0,
          casual_leaves DECIMAL(5,1) DEFAULT 0,
          half_days DECIMAL(5,1) DEFAULT 0,
          FOREIGN KEY (employee_id) REFERENCES employees(id) ON DELETE CASCADE,
          UNIQUE(employee_id, year)
      )
    `);

    console.log("Creating leave_requests table...");
    await connection.execute(`
      CREATE TABLE IF NOT EXISTS leave_requests (
          id INT AUTO_INCREMENT PRIMARY KEY,
          employee_id VARCHAR(50),
          type VARCHAR(50) NOT NULL,
          start_date DATE NOT NULL,
          end_date DATE NOT NULL,
          reason TEXT,
          status VARCHAR(50) DEFAULT 'pending',
          no_pay_days DECIMAL(5,1) DEFAULT 0,
          created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
          FOREIGN KEY (employee_id) REFERENCES employees(id) ON DELETE CASCADE
      )
    `);

    console.log("Altering deductions table...");
    try {
      await connection.execute(`ALTER TABLE deductions ADD COLUMN no_pay_amount DECIMAL(15,2) DEFAULT 0`);
    } catch(e: any) {
      if (e.code === 'ER_DUP_FIELDNAME') {
        console.log("no_pay_amount column already exists in deductions.");
      } else {
        throw e;
      }
    }

    console.log("Altering salary_approvals table...");
    try {
      await connection.execute(`ALTER TABLE salary_approvals ADD COLUMN no_pay_amount DECIMAL(15,2) DEFAULT 0`);
    } catch(e: any) {
       if (e.code === 'ER_DUP_FIELDNAME') {
        console.log("no_pay_amount column already exists in salary_approvals.");
      } else {
        throw e;
      }
    }
    console.log("Creating projects table...");
    await connection.execute(`
      CREATE TABLE IF NOT EXISTS projects (
          id INT AUTO_INCREMENT PRIMARY KEY,
          name VARCHAR(255) NOT NULL,
          description TEXT,
          status VARCHAR(50) DEFAULT 'active',
          created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);

    console.log("Creating teams table...");
    await connection.execute(`
      CREATE TABLE IF NOT EXISTS teams (
          id INT AUTO_INCREMENT PRIMARY KEY,
          name VARCHAR(255) NOT NULL,
          description TEXT,
          created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);

    console.log("Creating team_members table...");
    await connection.execute(`
      CREATE TABLE IF NOT EXISTS team_members (
          team_id INT,
          employee_id VARCHAR(50),
          PRIMARY KEY (team_id, employee_id),
          FOREIGN KEY (team_id) REFERENCES teams(id) ON DELETE CASCADE,
          FOREIGN KEY (employee_id) REFERENCES employees(id) ON DELETE CASCADE
      )
    `);

    console.log("Creating tasks table...");
    await connection.execute(`
      CREATE TABLE IF NOT EXISTS tasks (
          id VARCHAR(50) PRIMARY KEY,
          title VARCHAR(255) NOT NULL,
          description TEXT,
          priority VARCHAR(50) DEFAULT 'medium',
          type VARCHAR(50) DEFAULT 'task',
          status VARCHAR(50) DEFAULT 'todo',
          epic VARCHAR(255),
          project_id INT,
          assignee_id VARCHAR(50),
          due_date DATE,
          created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
          FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE SET NULL,
          FOREIGN KEY (assignee_id) REFERENCES employees(id) ON DELETE SET NULL
      )
    `);

    console.log("Altering employees table for email...");
    try {
      await connection.execute(`ALTER TABLE employees ADD COLUMN email VARCHAR(255)`);
    } catch(e: any) {
       if (e.code === 'ER_DUP_FIELDNAME') {
        console.log("email column already exists in employees.");
      } else {
        throw e;
      }
    }

    console.log("Database schema updated successfully.");
  } catch (error) {
    console.error("Error setting up database:", error);
  } finally {
    await connection.end();
  }
}

setup();
