import mysql from "mysql2/promise";
import dotenv from "dotenv";
import path from "path";

dotenv.config({ path: path.join(__dirname, "../.env") });

async function alterAssets() {
  const dbName = process.env.DB_NAME || "flint_hr";
  const connection = await mysql.createConnection({
    host: process.env.DB_HOST || "localhost",
    port: Number(process.env.DB_PORT) || 3306,
    user: process.env.DB_USER || "root",
    password: process.env.DB_PASSWORD || "root",
    database: dbName,
  });

  console.log(`Connected to database: ${dbName}`);

  try {
    await connection.execute(`ALTER TABLE assets ADD COLUMN asset_id VARCHAR(100) UNIQUE NULL`);
    console.log("Added asset_id column");
  } catch (e: any) {
    if (e?.code === "ER_DUP_FIELDNAME") {
      console.log("asset_id column already exists");
    } else {
      console.error(e);
    }
  }

  try {
    await connection.execute(`ALTER TABLE assets ADD COLUMN serial_no VARCHAR(255) NULL`);
    console.log("Added serial_no column");
  } catch (e: any) {
    if (e?.code === "ER_DUP_FIELDNAME") {
      console.log("serial_no column already exists");
    } else {
      console.error(e);
    }
  }

  await connection.end();
}

alterAssets();
