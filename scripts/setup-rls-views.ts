import mysql from "mysql2/promise";
import dotenv from "dotenv";
import path from "path";

dotenv.config({ path: path.join(__dirname, "../.env") });

async function setupRLSViews() {
  const dbName = process.env.DB_NAME || "flint_hr";
  
  const connection = await mysql.createConnection({
    host: process.env.DB_HOST || "localhost",
    port: Number(process.env.DB_PORT) || 3306,
    user: process.env.DB_USER || "root",
    password: process.env.DB_PASSWORD || "root",
    database: dbName,
    multipleStatements: true
  });

  const tables = [
    "employees", "holidays", "shifts", "fixed_allowances", "variable_allowances",
    "ot_records", "deductions", "employee_requests", "repayment_plans", 
    "repayment_installments", "salary_approvals", "users", "attendance",
    "leave_allocations", "leave_requests", "projects", "teams", "team_members",
    "tasks", "assets", "biometric_devices", "biometric_users", "checkinout",
    "sch_class", "num_run", "num_run_deil", "user_of_run", "biometric_templates",
    "gate_passes", "promotion_plans", "notifications"
  ];

  try {
    console.log("Setting up Row Level Security (RLS) Views...");

    // 1. Create the tenant context function
    await connection.query("DROP FUNCTION IF EXISTS current_tenant_id");
    await connection.query(`
      CREATE FUNCTION current_tenant_id() 
      RETURNS VARCHAR(50) 
      NO SQL 
      DETERMINISTIC 
      RETURN IFNULL(@current_tenant_id, 'flint');
    `);

    for (const table of tables) {
      const internalTable = `tbl_${table}`;

      // Check if already renamed
      const [rows]: any = await connection.query(`SHOW TABLES LIKE '${internalTable}'`);
      
      if (rows.length === 0) {
        console.log(`Renaming ${table} to ${internalTable}...`);
        
        // 2. Rename existing table
        await connection.query(`RENAME TABLE \`${table}\` TO \`${internalTable}\``);
        
        // 3. Add tenant_id if it doesn't exist
        try {
          await connection.query(`ALTER TABLE \`${internalTable}\` ADD COLUMN tenant_id VARCHAR(50) NOT NULL DEFAULT 'flint', ADD INDEX idx_tenant_id (tenant_id)`);
        } catch (e: any) {
          if (e.code !== 'ER_DUP_FIELDNAME') throw e;
        }
      }

      // 4. Create View replacing the original table
      await connection.query(`CREATE OR REPLACE VIEW \`${table}\` AS SELECT * FROM \`${internalTable}\` WHERE tenant_id = current_tenant_id()`);

      // 5. Create BEFORE INSERT trigger to auto-inject tenant_id
      await connection.query(`DROP TRIGGER IF EXISTS trg_before_insert_${table}`);
      await connection.query(`
        CREATE TRIGGER trg_before_insert_${table} 
        BEFORE INSERT ON \`${internalTable}\`
        FOR EACH ROW 
        BEGIN 
          IF NEW.tenant_id IS NULL OR NEW.tenant_id = 'flint' THEN
            SET NEW.tenant_id = current_tenant_id();
          END IF;
        END;
      `);
      
      console.log(`✅ RLS enabled for ${table}`);
    }

    console.log("\n✅ RLS Architecture Successfully Deployed!");
  } catch (err) {
    console.error("Migration failed:", err);
  } finally {
    await connection.end();
    process.exit(0);
  }
}

setupRLSViews();
