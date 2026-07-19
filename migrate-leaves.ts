import { dbPool } from "./src/config/database";

async function runMigration() {
  try {
    console.log("Adding total_short_leaves to leave_allocations...");
    try {
      await dbPool.query(`ALTER TABLE leave_allocations ADD COLUMN total_short_leaves INT DEFAULT 0`);
      console.log("Column added.");
    } catch (e: any) {
      if (e.code === 'ER_DUP_FIELDNAME') console.log("Column already exists.");
      else throw e;
    }

    console.log("Migrating existing leave balances to total_short_leaves...");
    // 1 Full Day = 10 short leaves, 1 Half Day = 5 short leaves.
    await dbPool.query(`
      UPDATE leave_allocations 
      SET total_short_leaves = (COALESCE(annual_leaves, 0) + COALESCE(sick_leaves, 0) + COALESCE(casual_leaves, 0)) * 10 
                             + COALESCE(half_days, 0) * 5
    `);
    console.log("Migration complete.");

    // Update leave_requests to ensure we use Full Day instead of Annual/Sick/Casual
    console.log("Normalizing leave_requests types...");
    await dbPool.query(`
      UPDATE leave_requests 
      SET type = 'Full Day' 
      WHERE type IN ('Annual', 'Sick', 'Casual')
    `);
    console.log("Normalized old leave requests to Full Day.");

  } catch (error) {
    console.error("Migration failed:", error);
  } finally {
    process.exit(0);
  }
}

runMigration();
