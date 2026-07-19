import mysql from "mysql2/promise";
import dotenv from "dotenv";
import path from "path";
import bcrypt from "bcryptjs";

dotenv.config({ path: path.join(__dirname, "../.env") });

async function checkUsers() {
  const connection = await mysql.createConnection({
    host: process.env.DB_HOST || "localhost",
    port: Number(process.env.DB_PORT) || 3306,
    user: process.env.DB_USER || "root",
    password: process.env.DB_PASSWORD || "root",
    database: process.env.DB_NAME || "flint_hr",
  });

  try {
    const [rows]: any = await connection.execute("SELECT id, username, role, password_hash FROM users");
    console.log("Users in DB:");
    for (const user of rows) {
      console.log(`- ${user.username} (role: ${user.role})`);
      if (user.username === "ramodprabashwara@gmail.com") {
        const isMatch = await bcrypt.compare("pw-admin123", user.password_hash);
        console.log(`  Password match check: ${isMatch}`);
      }
    }
  } catch (err) {
    console.error(err);
  } finally {
    await connection.end();
  }
}
checkUsers();
