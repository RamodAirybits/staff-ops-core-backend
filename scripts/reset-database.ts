/**
 * Database Reset Script
 * 
 * Clears ALL data from the database while preserving table structure and the admin user.
 * Use this to get a fresh start for production.
 * 
 * Usage: npx tsx scripts/reset-database.ts
 * 
 * ⚠️  WARNING: This permanently deletes all data. There is no undo.
 */

import mysql from "mysql2/promise";
import dotenv from "dotenv";
import path from "path";

dotenv.config({ path: path.join(__dirname, "../.env") });

async function resetDatabase() {
  const dbName = process.env.DB_NAME || "flint_hr";

  console.log(`\n⚠️  WARNING: This will delete ALL data from database '${dbName}'`);
  console.log("   The admin user account will be preserved.\n");

  const connection = await mysql.createConnection({
    host: process.env.DB_HOST || "localhost",
    port: Number(process.env.DB_PORT) || 3306,
    user: process.env.DB_USER || "root",
    password: process.env.DB_PASSWORD || "root",
    database: dbName,
  });

  console.log(`Connected to database: ${dbName}`);

  try {
    // Disable foreign key checks for truncation
    await connection.execute("SET FOREIGN_KEY_CHECKS = 0");

      const tablesToTruncate = [
      "repayment_installments",
      "repayment_plans",
      "employee_requests",
      "salary_approvals",
      "deductions",
      "ot_records",
      "variable_allowances",
      "fixed_allowances",
      "attendance",
      "holidays",
      "checkinout",
      "biometric_users",
      "biometric_devices",
      "leave_requests",
      "leave_allocations",
      "team_members",
      "tasks",
      "assets",
      "teams",
      "projects",
    ];

    for (const table of tablesToTruncate) {
      try {
        await connection.execute(`TRUNCATE TABLE \`${table}\``);
        console.log(`  ✓ Cleared: ${table}`);
      } catch (e: any) {
        if (e.code === "ER_NO_SUCH_TABLE") {
          console.log(`  ⚠ Skipped (not found): ${table}`);
        } else {
          throw e;
        }
      }
    }

    // Delete all non-admin users
    try {
      const [result]: any = await connection.execute(
        "DELETE FROM users WHERE username != 'admin'"
      );
      console.log(`  ✓ Cleared users: removed ${result.affectedRows} non-admin users`);
    } catch (e: any) {
      if (e.code === "ER_NO_SUCH_TABLE") {
        console.log("  ⚠ Skipped (not found): users");
      } else {
        throw e;
      }
    }

    // Delete all employees
    try {
      const [result]: any = await connection.execute("DELETE FROM employees");
      console.log(`  ✓ Cleared employees: removed ${result.affectedRows} records`);
    } catch (e: any) {
      if (e.code === "ER_NO_SUCH_TABLE") {
        console.log("  ⚠ Skipped (not found): employees");
      } else {
        throw e;
      }
    }

    // Re-enable foreign key checks
    await connection.execute("SET FOREIGN_KEY_CHECKS = 1");

    console.log("\n✅ Database reset completed successfully!");
    console.log("   All test data has been removed.");
    console.log("   Admin user has been preserved.");
    console.log("\n   You can now start fresh with production data.\n");
  } catch (error) {
    console.error("❌ Database reset failed:", error);
    await connection.execute("SET FOREIGN_KEY_CHECKS = 1").catch(() => {});
    process.exit(1);
  } finally {
    await connection.end();
  }
}

resetDatabase();
