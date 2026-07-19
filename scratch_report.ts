import { catalogDbPool } from "./src/config/database";

async function run() {
  try {
    const [rows] = await catalogDbPool.query("SHOW TABLES;");
    console.log(rows);
  } catch (err) {
    console.error(err);
  } finally {
    process.exit(0);
  }
}
run();
