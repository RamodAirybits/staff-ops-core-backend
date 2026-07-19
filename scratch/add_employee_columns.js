const mysql = require('mysql2/promise');

async function run() {
  const connection = await mysql.createConnection({
    host: 'localhost',
    user: 'root',
    password: 'root',
    database: 'flint_hr'
  });

  try {
    console.log("Adding name_with_initials column...");
    await connection.query("ALTER TABLE employees ADD COLUMN name_with_initials VARCHAR(255) DEFAULT NULL AFTER name;");
    console.log("name_with_initials column added successfully.");
  } catch (err) {
    console.error("Error adding name_with_initials:", err.message);
  }

  try {
    console.log("Adding nickname column...");
    await connection.query("ALTER TABLE employees ADD COLUMN nickname VARCHAR(255) DEFAULT NULL AFTER name_with_initials;");
    console.log("nickname column added successfully.");
  } catch (err) {
    console.error("Error adding nickname:", err.message);
  }

  await connection.end();
}

run();
