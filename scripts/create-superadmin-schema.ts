import mysql from 'mysql2/promise';
import dotenv from 'dotenv';
import path from 'path';

dotenv.config({ path: path.join(__dirname, '../.env') });

async function createSuperAdminSchema() {
  const connection = await mysql.createConnection({
    host: process.env.DB_HOST || 'localhost',
    port: Number(process.env.DB_PORT) || 3306,
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || 'root',
    database: process.env.DB_NAME || 'flint_hr',
    multipleStatements: true,
  });

  try {
    console.log('🔧 Creating super‑admin schema...');
    // Plans table
    await connection.query(`
      CREATE TABLE IF NOT EXISTS plans (
        id INT AUTO_INCREMENT PRIMARY KEY,
        name VARCHAR(50) NOT NULL UNIQUE,
        max_employees INT NULL,
        storage_gb INT NULL,
        modules JSON NOT NULL,
        price_cents INT NOT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
    `);

    // Insert default plans (prices in INR cents)
    await connection.query(`
      INSERT IGNORE INTO plans (name, max_employees, storage_gb, modules, price_cents) VALUES
        ('Basic', 100, 0, '["Payroll","Attendance","Leave"]', 50000),
        ('Pro', 500, 50, '["Payroll","Attendance","Leave","Assets","Gatepass"]', 150000),
        ('Enterprise', NULL, NULL, '["Payroll","Attendance","Leave","Assets","Gatepass","Reports","Analytics"]', 500000);
    `);

    // Tenant plans linkage
    await connection.query(`
      CREATE TABLE IF NOT EXISTS tenant_plans (
        tenant_id VARCHAR(50) PRIMARY KEY,
        plan_id INT NOT NULL,
        effective_from TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        expires_at TIMESTAMP NULL,
        FOREIGN KEY (tenant_id) REFERENCES tenants(id) ON DELETE CASCADE,
        FOREIGN KEY (plan_id) REFERENCES plans(id) ON DELETE RESTRICT
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
    `);

    // Audit logs
    await connection.query(`
      CREATE TABLE IF NOT EXISTS audit_logs (
        id BIGINT AUTO_INCREMENT PRIMARY KEY,
        tenant_id VARCHAR(50) NOT NULL,
        admin_user_id VARCHAR(50) NOT NULL,
        action VARCHAR(100) NOT NULL,
        target_type VARCHAR(50) NULL,
        target_id VARCHAR(50) NULL,
        details JSON NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        INDEX idx_tenant (tenant_id),
        INDEX idx_admin (admin_user_id)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
    `);

    // Impersonations
    await connection.query(`
      CREATE TABLE IF NOT EXISTS impersonations (
        id BIGINT AUTO_INCREMENT PRIMARY KEY,
        admin_user_id VARCHAR(50) NOT NULL,
        tenant_id VARCHAR(50) NOT NULL,
        target_user_id VARCHAR(50) NOT NULL,
        reason TEXT NOT NULL,
        started_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        expires_at TIMESTAMP NOT NULL,
        status ENUM('active','ended') NOT NULL DEFAULT 'active',
        INDEX idx_admin (admin_user_id),
        INDEX idx_tenant (tenant_id)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
    `);

    // System config (single row)
    await connection.query(`
      CREATE TABLE IF NOT EXISTS system_config (
        id INT PRIMARY KEY CHECK (id = 1),
        maintenance_mode TINYINT(1) NOT NULL DEFAULT 0,
        maintenance_message TEXT NULL,
        announcement_message TEXT NULL,
        announcement_type VARCHAR(20) NULL,
        announcement_created_at TIMESTAMP NULL,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
    `);
    // Ensure single row exists
    await connection.query(`INSERT IGNORE INTO system_config (id) VALUES (1);`);

    // Maintenance allowed IPs (separate table)
    await connection.query(`
      CREATE TABLE IF NOT EXISTS maintenance_allowed_ips (
        id INT AUTO_INCREMENT PRIMARY KEY,
        ip VARCHAR(45) NOT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        UNIQUE KEY uniq_ip (ip)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
    `);

    console.log('✅ Super‑admin schema created successfully.');
  } catch (err) {
    console.error('❌ Error creating schema:', err);
  } finally {
    await connection.end();
    process.exit(0);
  }
}

createSuperAdminSchema();
