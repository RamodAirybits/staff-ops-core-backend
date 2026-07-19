/**
 * One-time migration: Set all loan start dates to May 2026
 * and rebuild pending installments accordingly.
 *
 * Run with: node scripts/migrate-loans-to-may-2026.ts  (after ts-node compile)
 * Or use the JS version: node scripts/migrate-loans-may2026.js
 */

import mysql from "mysql2/promise";
import dotenv from "dotenv";
import path from "path";

dotenv.config({ path: path.join(__dirname, "../.env") });

const NEW_START_MONTH = "2026-05";

function addMonths(monthKey: string, delta: number): string {
  const [yStr, mStr] = monthKey.split("-");
  const y = Number(yStr);
  const m = Number(mStr);
  const base = new Date(y, m - 1, 1);
  base.setMonth(base.getMonth() + delta);
  const yy = base.getFullYear();
  const mm = String(base.getMonth() + 1).padStart(2, "0");
  return `${yy}-${mm}`;
}

async function run() {
  const connection = await mysql.createConnection({
    host: process.env.DB_HOST || "localhost",
    user: process.env.DB_USER || "root",
    password: process.env.DB_PASSWORD || "root",
    database: process.env.DB_NAME || "flint_hr",
  });

  try {
    console.log("Fetching all loan repayment plans from tbl_repayment_plans...");
    const [loanPlans] = await connection.execute<any[]>(
      "SELECT * FROM tbl_repayment_plans WHERE type = 'loan'"
    );

    if (!loanPlans.length) {
      console.log("No loan records found.");
      return;
    }

    console.log(`Found ${loanPlans.length} loan(s) to update.`);

    for (const plan of loanPlans) {
      console.log(`\nUpdating loan [${plan.id}] employee: ${plan.employee_id}`);
      console.log(`  ${plan.start_month_key}  =>  ${NEW_START_MONTH}`);

      await connection.execute(
        "UPDATE tbl_repayment_plans SET start_month_key = ? WHERE id = ?",
        [NEW_START_MONTH, plan.id]
      );

      const [insts] = await connection.execute<any[]>(
        "SELECT * FROM tbl_repayment_installments WHERE plan_id = ? ORDER BY month_key ASC",
        [plan.id]
      );

      const dur = Number(plan.duration_months) || 1;
      const amt = Math.ceil(Number(plan.amount) / dur);
      const paidCount = insts.filter((i: any) => i.status === "Paid").length;

      await connection.execute(
        "DELETE FROM tbl_repayment_installments WHERE plan_id = ? AND status = 'Pending'",
        [plan.id]
      );
      console.log(`  Deleted pending. ${paidCount} paid preserved.`);

      const pendingCount = dur - paidCount;
      for (let i = 0; i < pendingCount; i++) {
        const mk = addMonths(NEW_START_MONTH, paidCount + i);
        await connection.execute(
          "INSERT INTO tbl_repayment_installments (plan_id, month_key, status, amount, tenant_id) VALUES (?, ?, 'Pending', ?, ?)",
          [plan.id, mk, amt, plan.tenant_id || "flint"]
        );
        console.log(`  Installment: ${mk} => Rs.${amt}`);
      }
    }

    console.log(`\nDone! ${loanPlans.length} loan(s) updated to May 2026.`);
  } catch (err) {
    console.error("Migration failed:", err);
    throw err;
  } finally {
    await connection.end();
  }
}

run().catch(e => { console.error(e); process.exit(1); });
