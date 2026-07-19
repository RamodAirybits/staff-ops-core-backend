import mysql from "mysql2/promise";
import { env } from "./env";
import { dbContext } from "./db-context";

/**
 * The raw underlying pool — always connects to the shared single database.
 */
const rawPool = mysql.createPool({
  host: env.db.host,
  port: env.db.port,
  user: env.db.user,
  password: env.db.password,
  database: env.db.name,
  waitForConnections: true,
  connectionLimit: env.db.connectionLimit,
  queueLimit: 0,
});

/**
 * Tenant-aware database pool proxy.
 *
 * When a request passes through the tenant middleware, the active tenant_id
 * is stored in AsyncLocalStorage (dbContext). This proxy intercepts every
 * `query()` and `execute()` call, automatically prepending
 *   SET @current_tenant_id = '<tenantId>';
 * on the SAME connection before running the real query.
 *
 * This means ALL existing controllers and services work with ZERO changes.
 * MySQL Views (or WHERE clauses added later) can then read
 * current_tenant_id() / @current_tenant_id to filter rows.
 */
export const dbPool: mysql.Pool = new Proxy(rawPool, {
  get(target, prop) {
    // Intercept query
    if (prop === "query") {
      return async (...args: any[]) => {
        const tenantId = dbContext.getStore() || "flint";
        const conn = await target.getConnection();
        try {
          await conn.query("SET @current_tenant_id = ?", [tenantId]);
          return await (conn as any).query(...args);
        } finally {
          conn.release();
        }
      };
    }

    // Intercept execute
    if (prop === "execute") {
      return async (...args: any[]) => {
        const tenantId = dbContext.getStore() || "flint";
        const conn = await target.getConnection();
        try {
          await conn.query("SET @current_tenant_id = ?", [tenantId]);
          return await (conn as any).execute(...args);
        } finally {
          conn.release();
        }
      };
    }

    // Intercept getConnection to wrap it so the caller also gets the session variable set
    if (prop === "getConnection") {
      return async () => {
        const tenantId = dbContext.getStore() || "flint";
        const conn = await target.getConnection();
        await conn.query("SET @current_tenant_id = ?", [tenantId]);
        return conn;
      };
    }

    // Pass through all other properties (pool.end, pool.pool, etc.)
    const value = (target as any)[prop];
    return typeof value === "function" ? value.bind(target) : value;
  },
}) as mysql.Pool;

/**
 * Alias: the raw pool (no tenant scoping) for catalog/admin operations.
 */
export const catalogDbPool = rawPool;

export async function checkDatabaseConnection(): Promise<void> {
  const connection = await rawPool.getConnection();
  try {
    await connection.ping();

    // Create tenants catalog table if it doesn't exist
    await connection.query(`
      CREATE TABLE IF NOT EXISTS tenants (
        id VARCHAR(50) PRIMARY KEY,
        company_name VARCHAR(255) NOT NULL,
        subdomain VARCHAR(100) UNIQUE NOT NULL,
        custom_domain VARCHAR(255) UNIQUE NULL,
        status VARCHAR(50) NOT NULL DEFAULT 'active',
        plan_tier VARCHAR(50) NOT NULL DEFAULT 'basic',
        max_users INT NOT NULL DEFAULT 50,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        INDEX idx_subdomain (subdomain)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);

    // Ensure FLINT tenant exists (the production tenant)
    await connection.query(`
      INSERT IGNORE INTO tenants (id, company_name, subdomain, status, plan_tier)
      VALUES ('flint', 'Flint', 'flint', 'active', 'enterprise')
    `);

    // Create notifications table if it doesn't exist
    await connection.query(`
      CREATE TABLE IF NOT EXISTS notifications (
        id INT AUTO_INCREMENT PRIMARY KEY,
        type VARCHAR(100) NOT NULL,
        title VARCHAR(255) NOT NULL,
        message TEXT NOT NULL,
        reference_id VARCHAR(100),
        reference_type VARCHAR(100),
        target_role VARCHAR(50) DEFAULT 'admin',
        is_read TINYINT(1) DEFAULT 0,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // NOTE: promotion_plans is now an RLS VIEW created by the Promotion Module setup.
    // The old tbl_promotion_plans table has been replaced. Do NOT try to create a table here.


    // Create gate_passes table if it doesn't exist
    await connection.query(`
      CREATE TABLE IF NOT EXISTS gate_passes (
        id INT AUTO_INCREMENT PRIMARY KEY,
        gate_pass_no VARCHAR(50) NOT NULL UNIQUE,
        company_name VARCHAR(255) NOT NULL,
        employee_id VARCHAR(50) NOT NULL,
        vehicle_no VARCHAR(50) NULL,
        gate_pass_date DATE NOT NULL,
        time_out TIME NOT NULL,
        time_in TIME NULL,
        reason TEXT NOT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (employee_id) REFERENCES employees(id) ON DELETE CASCADE
      )
    `);

    // Create shifts table if it doesn't exist
    await connection.query(`
      CREATE TABLE IF NOT EXISTS shifts (
        id INT AUTO_INCREMENT PRIMARY KEY,
        name VARCHAR(255) NOT NULL,
        type VARCHAR(100) DEFAULT 'Full Day',
        category VARCHAR(100) DEFAULT 'Weekday',
        on_duty_time TIME NOT NULL,
        off_duty_time TIME NOT NULL,
        late_grace_minutes INT DEFAULT 0,
        early_leave_grace_minutes INT DEFAULT 0,
        check_in_start TIME NULL,
        check_in_end TIME NULL,
        check_out_start TIME NULL,
        check_out_end TIME NULL,
        break_start TIME NULL,
        break_end TIME NULL,
        deduct_break TINYINT(1) DEFAULT 0,
        min_minutes_present INT DEFAULT 0,
        min_minutes_half_day INT DEFAULT 0,
        must_check_in TINYINT(1) DEFAULT 1,
        must_check_out TINYINT(1) DEFAULT 1,
        is_paid_day TINYINT(1) DEFAULT 1,
        count_for_epf TINYINT(1) DEFAULT 1,
        is_cross_day TINYINT(1) DEFAULT 0,
        max_shift_duration INT DEFAULT 1440,
        display_color VARCHAR(50) DEFAULT '#000000',
        ot_eligible TINYINT(1) DEFAULT 1,
        early_ot_start_time TIME NULL,
        evening_ot_start_time TIME NULL,
        max_daily_ot_minutes INT DEFAULT 480,
        weekend_entire_ot TINYINT(1) DEFAULT 0,
        holiday_entire_ot TINYINT(1) DEFAULT 0,
        weekend_ot_multiplier DECIMAL(5,2) DEFAULT 1.0,
        holiday_ot_multiplier DECIMAL(5,2) DEFAULT 2.0,
        sunday_ot_multiplier DECIMAL(5,2) DEFAULT 2.0,
        normal_ot_rate DECIMAL(15,2) DEFAULT 200.0,
        saturday_on_duty_time TIME NULL,
        saturday_off_duty_time TIME NULL,
        saturday_late_grace_minutes INT DEFAULT 0,
        saturday_early_leave_grace_minutes INT DEFAULT 0,
        saturday_early_ot_start_time TIME NULL,
        saturday_evening_ot_start_time TIME NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);

    const safeAlterTable = async (query: string) => {
      try {
        await connection.query(query);
      } catch (e: any) {
        if (e?.code === "ER_WRONG_OBJECT" || e?.message?.includes("is not BASE TABLE")) {
          // Replace 'ALTER TABLE table_name' with 'ALTER TABLE tbl_table_name'
          let newQuery = query.replace(/ALTER TABLE ([a-zA-Z0-9_]+)/i, "ALTER TABLE tbl_$1");
          // Also replace 'REFERENCES table_name' with 'REFERENCES tbl_table_name'
          newQuery = newQuery.replace(/REFERENCES ([a-zA-Z0-9_]+)/i, "REFERENCES tbl_$1");
          try {
            await connection.query(newQuery);
            return;
          } catch (innerE: any) {
            if (innerE?.code !== "ER_DUP_FIELDNAME" && innerE?.code !== "ER_DUP_KEY" && !innerE.message?.includes("Duplicate")) {
              console.warn(`Migration warning for query [${newQuery}]:`, innerE.message);
            }
            return;
          }
        }
        if (e?.code !== "ER_DUP_FIELDNAME" && e?.code !== "ER_DUP_KEY" && !e.message?.includes("Duplicate")) {
          console.warn(`Migration warning for query [${query}]:`, e.message);
        }
      }
    };

    // Array of ALTER TABLE queries to run safely
    const alterQueries = [
      "ALTER TABLE users ADD COLUMN module_access TEXT NULL",
      "ALTER TABLE repayment_installments ADD COLUMN amount DECIMAL(10,2) NOT NULL DEFAULT 0",
      "ALTER TABLE employees ADD COLUMN ot_enabled TINYINT(1) NOT NULL DEFAULT 1",
      "ALTER TABLE employees ADD COLUMN early_ot_enabled TINYINT(1) NOT NULL DEFAULT 1",
      "ALTER TABLE employees ADD COLUMN epf_enabled TINYINT(1) NOT NULL DEFAULT 1",
      "ALTER TABLE employees ADD COLUMN category VARCHAR(50) NOT NULL DEFAULT 'office'",
      "ALTER TABLE employees ADD COLUMN employee_type VARCHAR(50) NOT NULL DEFAULT 'Permanent'",
      "ALTER TABLE employees ADD COLUMN intern_period_months INT NULL DEFAULT NULL",
      "ALTER TABLE employees ADD COLUMN intern_end_date DATE NULL DEFAULT NULL",
      "ALTER TABLE employees ADD COLUMN profile_photo LONGTEXT NULL",
      "ALTER TABLE employees ADD COLUMN shift_id INT NULL",
      "ALTER TABLE employees ADD FOREIGN KEY (shift_id) REFERENCES shifts(id) ON DELETE SET NULL",
      "ALTER TABLE employees ADD COLUMN saturday_shift_id INT NULL",
      "ALTER TABLE employees ADD FOREIGN KEY (saturday_shift_id) REFERENCES shifts(id) ON DELETE SET NULL",
      "ALTER TABLE employees ADD COLUMN sunday_shift_id INT NULL",
      "ALTER TABLE employees ADD FOREIGN KEY (sunday_shift_id) REFERENCES shifts(id) ON DELETE SET NULL",
      "ALTER TABLE employees ADD COLUMN off_days VARCHAR(50) DEFAULT 'sunday'",
      "ALTER TABLE employees ADD COLUMN evening_ot_enabled TINYINT(1) NOT NULL DEFAULT 1",
      "ALTER TABLE employees ADD COLUMN epf_no VARCHAR(100) NULL",
      "ALTER TABLE employees ADD COLUMN etf_no VARCHAR(100) NULL",
      "ALTER TABLE attendance ADD COLUMN early_ot_hours DECIMAL(10,2) DEFAULT 0",
      "ALTER TABLE attendance ADD COLUMN evening_ot_hours DECIMAL(10,2) DEFAULT 0",
      "ALTER TABLE shifts ADD COLUMN saturday_on_duty_time TIME NULL",
      "ALTER TABLE shifts ADD COLUMN saturday_off_duty_time TIME NULL",
      "ALTER TABLE shifts ADD COLUMN saturday_late_grace_minutes INT DEFAULT 0",
      "ALTER TABLE shifts ADD COLUMN saturday_early_leave_grace_minutes INT DEFAULT 0",
      "ALTER TABLE shifts ADD COLUMN saturday_early_ot_start_time TIME NULL",
      "ALTER TABLE shifts ADD COLUMN saturday_evening_ot_start_time TIME NULL",
      "ALTER TABLE shifts ADD COLUMN sunday_ot_multiplier DECIMAL(5,2) DEFAULT 2.0",
      "ALTER TABLE shifts MODIFY COLUMN holiday_ot_multiplier DECIMAL(5,2) DEFAULT 2.0",
      // deductions table - late deduction columns
      "ALTER TABLE deductions ADD COLUMN late_minutes DECIMAL(10,2) DEFAULT 0",
      "ALTER TABLE deductions ADD COLUMN late_deduction DECIMAL(15,2) DEFAULT 0",
      "ALTER TABLE deductions ADD COLUMN waive_late TINYINT(1) NOT NULL DEFAULT 0",
      // deductions table - no_pay_amount (may already exist on older installs)
      "ALTER TABLE deductions ADD COLUMN no_pay_amount DECIMAL(15,2) DEFAULT 0",
      // leave allocations - total_short_leaves
      "ALTER TABLE leave_allocations ADD COLUMN total_short_leaves INT DEFAULT 0",
    ];

    for (const query of alterQueries) {
      await safeAlterTable(query);
    }
    
    // Initialize leave allocations
    try {
      await connection.query(`
        UPDATE tbl_leave_allocations 
        SET total_short_leaves = (COALESCE(annual_leaves, 0) + COALESCE(sick_leaves, 0) + COALESCE(casual_leaves, 0)) * 10 
                               + COALESCE(half_days, 0) * 5
        WHERE total_short_leaves = 0
      `);
    } catch (e: any) {
      console.warn("Leave allocation initialization skipped:", e.message);
    }
  } finally {
    connection.release();
  }
}
