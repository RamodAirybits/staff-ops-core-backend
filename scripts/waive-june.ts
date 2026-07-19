import { dbPool } from "../src/config/database";

async function main() {
  const monthKey = "2026-06";
  try {
    console.log(`Starting to waive all late deductions for ${monthKey}...`);

    // 1. Get all employees
    const [employees]: any = await dbPool.query("SELECT id, tenant_id FROM tbl_employees");
    
    // 2. Loop through and upsert
    let count = 0;
    for (const emp of employees) {
      const [existing]: any = await dbPool.query(
        "SELECT id FROM tbl_deductions WHERE employee_id = ? AND month_key = ?",
        [emp.id, monthKey]
      );

      if (existing.length > 0) {
        await dbPool.query(
          "UPDATE tbl_deductions SET waive_late = 1, late_deduction = 0 WHERE id = ?",
          [existing[0].id]
        );
      } else {
        await dbPool.query(
          `INSERT INTO tbl_deductions (
            tenant_id, employee_id, month_key, epf8, welfare, 
            festival_advance, office_loan, salary_advance, 
            no_pay_amount, late_minutes, late_deduction, waive_late
          ) VALUES (?, ?, ?, 0, 500, 0, 0, 0, 0, 0, 0, 1)`,
          [emp.tenant_id, emp.id, monthKey]
        );
      }
      count++;
    }

    console.log(`Successfully waived late deductions for ${count} employees in ${monthKey}.`);
    process.exit(0);
  } catch (error) {
    console.error("Failed to waive late deductions:", error);
    process.exit(1);
  }
}

main();
