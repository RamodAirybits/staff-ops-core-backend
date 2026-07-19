import { catalogDbPool } from "./src/config/database";

async function main() {
  try {
    const connection = await catalogDbPool.getConnection();
    const [rows] = await connection.query("SHOW TABLES LIKE '%attendance%';");
    console.log("Tables:", rows);

    const [desc] = await connection.query("DESCRIBE attendance;");
    console.log("Attendance schema:", desc);

    // Get count of June records
    const [count] = await connection.query("SELECT COUNT(*) as count FROM attendance WHERE date >= '2026-06-01' AND date <= '2026-06-30';");
    console.log("June records count:", count);

    connection.release();
  } catch (err) {
    console.error(err);
  } finally {
    process.exit(0);
  }
}

main();
