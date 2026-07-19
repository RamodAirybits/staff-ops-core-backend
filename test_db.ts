import { dbPool } from "./src/config/database";

async function test() {
  try {
    const [rows] = await dbPool.execute("SELECT id, username, role, employee_id, module_access, created_at FROM users ORDER BY id DESC");
    console.log("Users:", rows);
  } catch (err) {
    console.error("Error executing query:", err);
  }
  process.exit(0);
}
test();
