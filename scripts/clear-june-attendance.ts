import { dbPool } from '../src/config/database';

async function clearJuneAttendance() {
  try {
    console.log("Connecting to database...");
    const [result]: any = await dbPool.query(
      "DELETE FROM attendance WHERE MONTH(record_date) = 6"
    );
    console.log(`Deleted ${result.affectedRows} attendance records for June.`);
  } catch (error) {
    console.error("Error deleting records:", error);
  } finally {
    process.exit(0);
  }
}

clearJuneAttendance();
