/**
 * Seed Script — Two Additional Test Employees
 *
 * Inserts two realistic test employees along with their
 * fixed_allowances and user login accounts.
 *
 * Usage: npx tsx scripts/seed-test-employees.ts
 */

import mysql from "mysql2/promise";
import bcrypt from "bcryptjs";
import dotenv from "dotenv";
import path from "path";

dotenv.config({ path: path.join(__dirname, "../.env") });

const employees = [
  {
    id: "EMP-TEST-003",
    name: "Nishadi Perera",
    nic: "982345678V",
    department: "Finance",
    role: "Financial Analyst",
    salary: 95000.0,
    contact: "0712345678",
    email: "nishadi.perera@staffops.lk",
    join_date: "2023-03-15",
    status: "active",
    company: "StaffOps Pvt Ltd",
    gender: "Female",
    dob: "1998-07-22",
    marital_status: "Single",
    nationality: "Sri Lankan",
    tax_id: "TAX-FIN-003",
    social_insurance: "SI-0098",
    health_insurance: "Company Insurance",
    address: "45/B, Dutugemunu Street, Dehiwala",
    country: "Sri Lanka",
    state: "Western Province",
    city: "Dehiwala",
    post_code: "10350",
    emergency_name: "Chaminda Perera",
    emergency_phone: "0777123456",
    emergency_relation: "Father",
    office: "Head Office",
    line_manager: "Priya Bandara",
    category: "office",
    allowances: {
      allowance01: 8000,
      allowance01_type: "Transport Allowance",
      allowance02: 5000,
      allowance02_type: "Meal Allowance",
      allowance03: 0,
      allowance03_type: null,
    },
    username: "nishadi.perera",
    password: "Test@1234",
  },
  {
    id: "EMP-TEST-004",
    name: "Kasun Rajapaksha",
    nic: "901234567V",
    department: "Engineering",
    role: "Software Engineer",
    salary: 120000.0,
    contact: "0765432100",
    email: "kasun.rajapaksha@staffops.lk",
    join_date: "2022-08-01",
    status: "active",
    company: "StaffOps Pvt Ltd",
    gender: "Male",
    dob: "1990-11-05",
    marital_status: "Married",
    nationality: "Sri Lankan",
    tax_id: "TAX-ENG-004",
    social_insurance: "SI-0142",
    health_insurance: "Company Insurance",
    address: "12/3, Station Road, Nugegoda",
    country: "Sri Lanka",
    state: "Western Province",
    city: "Nugegoda",
    post_code: "10250",
    emergency_name: "Sumedha Rajapaksha",
    emergency_phone: "0714567890",
    emergency_relation: "Spouse",
    office: "Head Office",
    line_manager: "Dilshan Fernando",
    category: "office",
    allowances: {
      allowance01: 10000,
      allowance01_type: "Transport Allowance",
      allowance02: 6000,
      allowance02_type: "Meal Allowance",
      allowance03: 3000,
      allowance03_type: "Phone Allowance",
    },
    username: "kasun.rajapaksha",
    password: "Test@1234",
  },
];

async function seed() {
  const connection = await mysql.createConnection({
    host: process.env.DB_HOST || "localhost",
    port: Number(process.env.DB_PORT) || 3306,
    user: process.env.DB_USER || "root",
    password: process.env.DB_PASSWORD || "root",
    database: process.env.DB_NAME || "flint_hr",
  });

  console.log("Connected to database:", process.env.DB_NAME || "flint_hr");

  try {
    for (const emp of employees) {
      // --------------------------------------------------
      // 1. Insert employee (skip if already exists)
      // --------------------------------------------------
      const [existing]: any = await connection.execute(
        "SELECT id FROM employees WHERE id = ?",
        [emp.id]
      );

      if (existing.length > 0) {
        console.log(`⚠️  Employee ${emp.id} (${emp.name}) already exists — skipping.`);
      } else {
        await connection.execute(
          `INSERT INTO employees
            (id, name, nic, department, role, salary, contact, email,
             join_date, status, company, gender, dob, marital_status,
             nationality, tax_id, social_insurance, health_insurance,
             address, country, state, city, post_code,
             emergency_name, emergency_phone, emergency_relation,
             office, line_manager, category)
           VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`,
          [
            emp.id, emp.name, emp.nic, emp.department, emp.role,
            emp.salary, emp.contact, emp.email, emp.join_date,
            emp.status, emp.company, emp.gender, emp.dob,
            emp.marital_status, emp.nationality, emp.tax_id,
            emp.social_insurance, emp.health_insurance, emp.address,
            emp.country, emp.state, emp.city, emp.post_code,
            emp.emergency_name, emp.emergency_phone, emp.emergency_relation,
            emp.office, emp.line_manager, emp.category,
          ]
        );
        console.log(`✅ Employee created: ${emp.id} — ${emp.name}`);

        // --------------------------------------------------
        // 2. Insert fixed allowances
        // --------------------------------------------------
        await connection.execute(
          `INSERT INTO fixed_allowances
            (employee_id, allowance01, allowance01_type,
             allowance02, allowance02_type,
             allowance03, allowance03_type)
           VALUES (?,?,?,?,?,?,?)`,
          [
            emp.id,
            emp.allowances.allowance01,
            emp.allowances.allowance01_type,
            emp.allowances.allowance02,
            emp.allowances.allowance02_type,
            emp.allowances.allowance03,
            emp.allowances.allowance03_type,
          ]
        );
        console.log(`   ↳ Fixed allowances inserted for ${emp.id}`);
      }

      // --------------------------------------------------
      // 3. Create user login account (skip if already exists)
      // --------------------------------------------------
      const [existingUser]: any = await connection.execute(
        "SELECT id FROM users WHERE username = ?",
        [emp.username]
      );

      if (existingUser.length > 0) {
        console.log(`⚠️  User account '${emp.username}' already exists — skipping.`);
      } else {
        const hash = await bcrypt.hash(emp.password, 10);
        await connection.execute(
          "INSERT INTO users (username, password_hash, role, employee_id) VALUES (?,?,?,?)",
          [emp.username, hash, "employee", emp.id]
        );
        console.log(`   ↳ User account created: ${emp.username} / ${emp.password}`);
      }
    }

    console.log("\n✅ Test employee seeding complete!");
    console.log("--------------------------------------");
    console.log(" EMP-TEST-003 | Nishadi Perera  | nishadi.perera  | Test@1234");
    console.log(" EMP-TEST-004 | Kasun Rajapaksha| kasun.rajapaksha| Test@1234");
    console.log("--------------------------------------");
  } catch (error) {
    console.error("❌ Seeding failed:", error);
    process.exit(1);
  } finally {
    await connection.end();
  }
}

seed();
