import { dbPool, catalogDbPool } from "./src/config/database";

async function main() {
  try {
    const [tblRows] = await catalogDbPool.query("SELECT * FROM tbl_deductions WHERE month_key = '2026-06'");
    console.log(`tbl_deductions count: ${(tblRows as any[]).length}`);
    if ((tblRows as any[]).length > 0) {
      console.log(`Sample from tbl_deductions:`, (tblRows as any[])[0]);
    }

    // Set context for tenant
    const { AsyncLocalStorage } = require('async_hooks');
    const { dbContext } = require('./src/config/db-context');
    
    dbContext.run('flint', async () => {
      const [viewRows] = await dbPool.query("SELECT * FROM deductions WHERE month_key = '2026-06'");
      console.log(`deductions view count: ${(viewRows as any[]).length}`);
      if ((viewRows as any[]).length > 0) {
        console.log(`Sample from deductions view:`, (viewRows as any[])[0]);
      }
      process.exit(0);
    });
  } catch (error) {
    console.error("Error:", error);
    process.exit(1);
  }
}
main();
