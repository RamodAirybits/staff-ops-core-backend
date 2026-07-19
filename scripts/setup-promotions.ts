import mysql from "mysql2/promise";
import dotenv from "dotenv";
import path from "path";

dotenv.config({ path: path.join(__dirname, "../.env") });

async function setupPromotionsDB() {
  const dbName = process.env.DB_NAME || "flint_hr";
  
  const connection = await mysql.createConnection({
    host: process.env.DB_HOST || "localhost",
    port: Number(process.env.DB_PORT) || 3306,
    user: process.env.DB_USER || "root",
    password: process.env.DB_PASSWORD || "root",
    database: dbName,
    multipleStatements: true
  });

  try {
    console.log("Setting up Promotion Module Tables...");

    // 1. Modify tbl_employees
    console.log("Adding columns to tbl_employees...");
    try {
      await connection.query(`ALTER TABLE tbl_employees ADD COLUMN current_grade VARCHAR(50) NULL`);
    } catch (e: any) { if (e.code !== 'ER_DUP_FIELDNAME') throw e; }
    try {
      await connection.query(`ALTER TABLE tbl_employees ADD COLUMN date_of_last_promotion DATE NULL`);
    } catch (e: any) { if (e.code !== 'ER_DUP_FIELDNAME') throw e; }

    // Seed mock grade for existing employees
    await connection.query(`UPDATE tbl_employees SET current_grade = 'G3' WHERE current_grade IS NULL`);

    // 2. Drop existing promotion plans view and table
    console.log("Cleaning up old promotion tables...");
    await connection.query(`DROP VIEW IF EXISTS promotion_plans`);
    await connection.query(`DROP TABLE IF EXISTS tbl_promotion_plans`);

    // 3. Create tbl_promotion_rules
    console.log("Creating tbl_promotion_rules...");
    await connection.query(`
      CREATE TABLE IF NOT EXISTS tbl_promotion_rules (
        id INT AUTO_INCREMENT PRIMARY KEY,
        rule_type ENUM('Agile', 'Public') NOT NULL DEFAULT 'Agile',
        target_grade VARCHAR(50) NOT NULL,
        min_tenure_months INT NOT NULL DEFAULT 12,
        min_kpi_score DECIMAL(5,2) NULL,
        requires_e_bar BOOLEAN NOT NULL DEFAULT FALSE,
        clean_disciplinary_record_months INT NOT NULL DEFAULT 6,
        tenant_id VARCHAR(50) NOT NULL DEFAULT 'flint',
        INDEX idx_tenant_id (tenant_id)
      );
    `);

    // Seed some mock rules
    // Using a simple INSERT IGNORE or assuming it's empty
    await connection.query(`TRUNCATE TABLE tbl_promotion_rules`);
    await connection.query(`
      INSERT INTO tbl_promotion_rules (rule_type, target_grade, min_tenure_months, min_kpi_score, requires_e_bar, clean_disciplinary_record_months, tenant_id)
      VALUES 
      ('Agile', 'G4', 12, 80.00, FALSE, 6, 'flint'),
      ('Agile', 'G5', 24, 85.00, FALSE, 12, 'flint'),
      ('Public', 'G4', 36, NULL, TRUE, 12, 'flint')
    `);

    // 4. Create tbl_efficiency_bars
    console.log("Creating tbl_efficiency_bars...");
    await connection.query(`
      CREATE TABLE IF NOT EXISTS tbl_efficiency_bars (
        id INT AUTO_INCREMENT PRIMARY KEY,
        employee_id VARCHAR(50) NOT NULL,
        exam_name VARCHAR(255) NOT NULL,
        passed_date DATE NOT NULL,
        tenant_id VARCHAR(50) NOT NULL DEFAULT 'flint',
        INDEX idx_emp (employee_id),
        INDEX idx_tenant_id (tenant_id)
      );
    `);

    // 5. Create tbl_disciplinary_records
    console.log("Creating tbl_disciplinary_records...");
    await connection.query(`
      CREATE TABLE IF NOT EXISTS tbl_disciplinary_records (
        id INT AUTO_INCREMENT PRIMARY KEY,
        employee_id VARCHAR(50) NOT NULL,
        warning_type VARCHAR(255) NOT NULL,
        date_issued DATE NOT NULL,
        active BOOLEAN NOT NULL DEFAULT TRUE,
        notes TEXT NULL,
        tenant_id VARCHAR(50) NOT NULL DEFAULT 'flint',
        INDEX idx_emp (employee_id),
        INDEX idx_tenant_id (tenant_id)
      );
    `);

    // 6. Create tbl_promotion_pipelines
    console.log("Creating tbl_promotion_pipelines...");
    await connection.query(`
      CREATE TABLE IF NOT EXISTS tbl_promotion_pipelines (
        id INT AUTO_INCREMENT PRIMARY KEY,
        employee_id VARCHAR(50) NOT NULL,
        current_grade VARCHAR(50) NULL,
        proposed_grade VARCHAR(50) NOT NULL,
        proposed_salary DECIMAL(15,2) NOT NULL,
        status ENUM('Pending Manager', 'Pending HR', 'Pending C-Suite', 'Approved', 'Rejected') NOT NULL DEFAULT 'Pending Manager',
        notes TEXT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        tenant_id VARCHAR(50) NOT NULL DEFAULT 'flint',
        INDEX idx_emp (employee_id),
        INDEX idx_tenant_id (tenant_id)
      );
    `);

    console.log("✅ Promotion Module DB Schema successfully deployed!");
  } catch (err) {
    console.error("Migration failed:", err);
  } finally {
    await connection.end();
    process.exit(0);
  }
}

setupPromotionsDB();
