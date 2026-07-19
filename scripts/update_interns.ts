import { catalogDbPool } from "../src/config/database";

async function updateInterns() {
  const employeesToUpdate = [
    { email: "hasaranga@company.com", joinedDate: "2026-03-31", endDate: "2026-09-30" },
    { email: "wijamunige@company.com", joinedDate: "2026-04-25", endDate: "2026-10-25" },
    { email: "malapalandage@company.com", joinedDate: "2026-04-25", endDate: "2026-10-25" },
    { email: "velgamage@company.com", joinedDate: "2026-04-30", endDate: "2026-10-30" },
    { email: "walimunige@company.com", joinedDate: "2026-05-12", endDate: "2026-11-12" },
    { email: "rathnayaka@company.com", joinedDate: "2026-05-30", endDate: "2026-11-30" }
  ];

  try {
    for (const emp of employeesToUpdate) {
      const [result] = await catalogDbPool.execute(
        `UPDATE employees 
         SET employee_type = 'Intern', intern_period_months = 6, intern_end_date = ?
         WHERE email = ?`,
        [emp.endDate, emp.email]
      );
      console.log(`Updated ${emp.email}:`, (result as any).affectedRows, "rows affected.");
      
      // Some installations use a view or tbl_ prefix depending on setup, 
      // let's also try tbl_employees just in case the above affected 0 rows
      if ((result as any).affectedRows === 0) {
          try {
             const [result2] = await catalogDbPool.execute(
                `UPDATE tbl_employees 
                 SET employee_type = 'Intern', intern_period_months = 6, intern_end_date = ?
                 WHERE email = ?`,
                [emp.endDate, emp.email]
              );
              console.log(`Updated ${emp.email} (tbl_employees):`, (result2 as any).affectedRows, "rows affected.");
          } catch(e) {
             // Ignore if tbl_employees doesn't exist
          }
      }
    }
  } catch (error) {
    console.error("Error updating interns:", error);
  } finally {
    process.exit(0);
  }
}

updateInterns();
