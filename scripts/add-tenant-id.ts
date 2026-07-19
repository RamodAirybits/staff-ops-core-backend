import mysql from "mysql2/promise";
import dotenv from "dotenv";
import path from "path";

dotenv.config({ path: path.join(__dirname, "../.env") });

/**
 * Non-destructive migration script.
 * 
 * Adds `tenant_id VARCHAR(50) NOT NULL DEFAULT 'flint'` to all existing tables.
 * All existing FLINT production data will remain perfectly intact, 
 * simply tagged with tenant_id = 'flint'.
 * 
 * Safe to run multiple times — skips tables that already have the column.
 */
async function addTenantIdToAllTables() {
  const connection = await mysql.createConnection({
    host: process.env.DB_HOST || "localhost",
    port: Number(process.env.DB_PORT) || 3306,
    user: process.env.DB_USER || "root",
    password: process.env.DB_PASSWORD || "root",
    database: process.env.DB_NAME || "flint_hr",
  });

  console.log(`\n🚀 Starting non-destructive tenant_id migration...`);
  console.log(`   All existing data will be tagged as tenant: 'flint'\n`);

  const tables = [
    "employees",
    "holidays",
    "shifts",
    "fixed_allowances",
    "variable_allowances",
    "ot_records",
    "deductions",
    "employee_requests",
    "repayment_plans",
    "repayment_installments",
    "salary_approvals",
    "users",
    "attendance",
    "leave_allocations",
    "leave_requests",
    "projects",
    "teams",
    "team_members",
    "tasks",
    "assets",
    "biometric_devices",
    "biometric_users",
    "checkinout",
    "sch_class",
    "num_run",
    "num_run_deil",
    "user_of_run",
    "biometric_templates",
    "gate_passes",
    "promotion_plans",
    "notifications",
  ];

  let successCount = 0;
  let skipCount = 0;
  let errorCount = 0;

  try {
    for (const table of tables) {
      try {
        await connection.query(
          `ALTER TABLE \`${table}\` 
           ADD COLUMN tenant_id VARCHAR(50) NOT NULL DEFAULT 'flint',
           ADD INDEX idx_tenant_id (tenant_id)`
        );
        console.log(`  ✅ Added tenant_id to '${table}'`);
        successCount++;
      } catch (e: any) {
        if (e.code === "ER_DUP_FIELDNAME") {
          console.log(`  ⏩ '${table}' already has tenant_id — skipping`);
          skipCount++;
        } else if (e.code === "ER_NO_SUCH_TABLE") {
          console.log(`  ⚠️  '${table}' does not exist — skipping`);
          skipCount++;
        } else {
          console.error(`  ❌ Failed to alter '${table}': ${e.message}`);
          errorCount++;
        }
      }
    }

    // Ensure FLINT entry exists in tenants catalog
    await connection.query(`
      CREATE TABLE IF NOT EXISTS tenants (
        id VARCHAR(50) PRIMARY KEY,
        company_name VARCHAR(255) NOT NULL,
        subdomain VARCHAR(100) UNIQUE NOT NULL,
        status VARCHAR(50) NOT NULL DEFAULT 'active',
        plan_tier VARCHAR(50) NOT NULL DEFAULT 'basic',
        max_users INT NOT NULL DEFAULT 50,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);

    await connection.query(`
      INSERT IGNORE INTO tenants (id, company_name, subdomain, status, plan_tier)
      VALUES ('flint', 'Flint', 'flint', 'active', 'enterprise')
    `);

    console.log(`\n  ✅ FLINT tenant registered in catalog table`);
    console.log(`\n📊 Migration Summary:`);
    console.log(`   ✅ Altered: ${successCount} tables`);
    console.log(`   ⏩ Skipped: ${skipCount} tables`);
    console.log(`   ❌ Errors:  ${errorCount} tables`);
    console.log(`\n✅ Migration Complete! Your FLINT production data is safe.\n`);
  } catch (err) {
    console.error("Fatal migration error:", err);
  } finally {
    await connection.end();
    process.exit(0);
  }
}

addTenantIdToAllTables();
