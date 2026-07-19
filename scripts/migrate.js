"use strict";
/**
 * Unified Database Migration Script
 *
 * Creates all required tables for Staff Ops (FLINT HR) in the correct order.
 * This script is idempotent — safe to run multiple times.
 *
 * Usage: npx tsx scripts/migrate.ts
 */
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.runMigrations = runMigrations;
const promise_1 = __importDefault(require("mysql2/promise"));
const bcryptjs_1 = __importDefault(require("bcryptjs"));
const dotenv_1 = __importDefault(require("dotenv"));
const path_1 = __importDefault(require("path"));
dotenv_1.default.config({ path: path_1.default.join(__dirname, "../.env") });
async function runMigrations(connection) {
    // ==========================================
    // 0. HOLIDAYS
    // ==========================================
    console.log("Creating holidays table...");
    await connection.execute(`
      CREATE TABLE IF NOT EXISTS holidays (
        id INT AUTO_INCREMENT PRIMARY KEY,
        date DATE NOT NULL,
        name VARCHAR(255) NOT NULL,
        type VARCHAR(100) DEFAULT 'mercantile',
        UNIQUE(date)
      )
    `);
    // ==========================================
    // 0.5. SHIFTS
    // ==========================================
    console.log("Creating shifts table...");
    await connection.execute(`
      CREATE TABLE IF NOT EXISTS shifts (
        id INT AUTO_INCREMENT PRIMARY KEY,
        name VARCHAR(255) NOT NULL,
        type VARCHAR(100) DEFAULT 'Full Day',
        category VARCHAR(100) DEFAULT 'Weekday',
        on_duty_time TIME NOT NULL,
        off_duty_time TIME NOT NULL,
        late_grace_minutes INT DEFAULT 0,
        early_leave_grace_minutes INT DEFAULT 0,
        check_in_start TIME NULL,
        check_in_end TIME NULL,
        check_out_start TIME NULL,
        check_out_end TIME NULL,
        break_start TIME NULL,
        break_end TIME NULL,
        deduct_break TINYINT(1) DEFAULT 0,
        min_minutes_present INT DEFAULT 0,
        min_minutes_half_day INT DEFAULT 0,
        must_check_in TINYINT(1) DEFAULT 1,
        must_check_out TINYINT(1) DEFAULT 1,
        is_paid_day TINYINT(1) DEFAULT 1,
        count_for_epf TINYINT(1) DEFAULT 1,
        is_cross_day TINYINT(1) DEFAULT 0,
        max_shift_duration INT DEFAULT 1440,
        display_color VARCHAR(50) DEFAULT '#000000',
        ot_eligible TINYINT(1) DEFAULT 1,
        early_ot_start_time TIME NULL,
        evening_ot_start_time TIME NULL,
        max_daily_ot_minutes INT DEFAULT 480,
        weekend_entire_ot TINYINT(1) DEFAULT 0,
        holiday_entire_ot TINYINT(1) DEFAULT 0,
        weekend_ot_multiplier DECIMAL(5,2) DEFAULT 1.0,
        holiday_ot_multiplier DECIMAL(5,2) DEFAULT 1.0,
        normal_ot_rate DECIMAL(15,2) DEFAULT 200.0,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);
    // ==========================================
    // 1. EMPLOYEES (core table — everything else references this)
    // ==========================================
    console.log("Creating employees table...");
    await connection.execute(`
      CREATE TABLE IF NOT EXISTS employees (
        id VARCHAR(50) PRIMARY KEY,
        name VARCHAR(255) NOT NULL,
        nic VARCHAR(50) UNIQUE NOT NULL,
        department VARCHAR(100),
        role VARCHAR(100),
        salary DECIMAL(15, 2) DEFAULT 0,
        contact VARCHAR(50),
        email VARCHAR(255),
        join_date DATE,
        status VARCHAR(50) DEFAULT 'active',
        company VARCHAR(255),
        gender VARCHAR(20) DEFAULT 'Male',
        dob DATE NULL,
        marital_status VARCHAR(50) DEFAULT '-',
        nationality VARCHAR(100) DEFAULT 'Sri Lankan',
        tax_id VARCHAR(100) DEFAULT '-',
        social_insurance VARCHAR(100) DEFAULT '-',
        health_insurance VARCHAR(255) DEFAULT 'Company Insurance',
        address TEXT NULL,
        country VARCHAR(100) DEFAULT 'Sri Lanka',
        state VARCHAR(100) DEFAULT 'Western Province',
        city VARCHAR(100) DEFAULT 'Colombo',
        post_code VARCHAR(20) DEFAULT '00100',
        emergency_name VARCHAR(255) NULL,
        emergency_phone VARCHAR(50) NULL,
        emergency_relation VARCHAR(100) NULL,
        office VARCHAR(255) DEFAULT 'Head Office',
        line_manager VARCHAR(255) NULL,
        category VARCHAR(50) NOT NULL DEFAULT 'office',
        shift_id INT NULL,
        ot_enabled TINYINT(1) NOT NULL DEFAULT 1,
        early_ot_enabled TINYINT(1) NOT NULL DEFAULT 1,
        evening_ot_enabled TINYINT(1) NOT NULL DEFAULT 1,
        epf_enabled TINYINT(1) NOT NULL DEFAULT 1,
        epf_no VARCHAR(100) NULL,
        etf_no VARCHAR(100) NULL,
        FOREIGN KEY (shift_id) REFERENCES shifts(id) ON DELETE SET NULL
      )
    `);
    // Ensure profile_photo exists even if employees table was created earlier
    try {
        await connection.execute(`ALTER TABLE employees ADD COLUMN profile_photo LONGTEXT NULL`);
    }
    catch (e) {
        if (e?.code !== "ER_DUP_FIELDNAME")
            throw e;
    }
    // ==========================================
    // 2. FIXED ALLOWANCES
    // ==========================================
    console.log("Creating fixed_allowances table...");
    await connection.execute(`
      CREATE TABLE IF NOT EXISTS fixed_allowances (
        employee_id VARCHAR(50) PRIMARY KEY,
        allowance01 DECIMAL(15, 2) DEFAULT 0,
        allowance01_type VARCHAR(100),
        allowance02 DECIMAL(15, 2) DEFAULT 0,
        allowance02_type VARCHAR(100),
        allowance03 DECIMAL(15, 2) DEFAULT 0,
        allowance03_type VARCHAR(100),
        FOREIGN KEY (employee_id) REFERENCES employees(id) ON DELETE CASCADE
      )
    `);
    // ==========================================
    // 3. VARIABLE ALLOWANCES
    // ==========================================
    console.log("Creating variable_allowances table...");
    await connection.execute(`
      CREATE TABLE IF NOT EXISTS variable_allowances (
        id INT AUTO_INCREMENT PRIMARY KEY,
        employee_id VARCHAR(50),
        month_key VARCHAR(10) NOT NULL,
        target_achievement DECIMAL(15, 2) DEFAULT 0,
        sales_commission DECIMAL(15, 2) DEFAULT 0,
        other_allowance DECIMAL(15, 2) DEFAULT 0,
        FOREIGN KEY (employee_id) REFERENCES employees(id) ON DELETE CASCADE,
        UNIQUE(employee_id, month_key)
      )
    `);
    // ==========================================
    // 4. OVERTIME RECORDS
    // ==========================================
    console.log("Creating ot_records table...");
    await connection.execute(`
      CREATE TABLE IF NOT EXISTS ot_records (
        id INT AUTO_INCREMENT PRIMARY KEY,
        employee_id VARCHAR(50),
        month_key VARCHAR(10) NOT NULL,
        amount DECIMAL(15, 2) DEFAULT 0,
        FOREIGN KEY (employee_id) REFERENCES employees(id) ON DELETE CASCADE,
        UNIQUE(employee_id, month_key)
      )
    `);
    // ==========================================
    // 5. DEDUCTIONS
    // ==========================================
    console.log("Creating deductions table...");
    await connection.execute(`
      CREATE TABLE IF NOT EXISTS deductions (
        id INT AUTO_INCREMENT PRIMARY KEY,
        employee_id VARCHAR(50),
        month_key VARCHAR(10) NOT NULL,
        epf8 DECIMAL(15, 2) DEFAULT 0,
        welfare DECIMAL(15, 2) DEFAULT 0,
        festival_advance DECIMAL(15, 2) DEFAULT 0,
        office_loan DECIMAL(15, 2) DEFAULT 0,
        salary_advance DECIMAL(15, 2) DEFAULT 0,
        no_pay_amount DECIMAL(15, 2) DEFAULT 0,
        FOREIGN KEY (employee_id) REFERENCES employees(id) ON DELETE CASCADE,
        UNIQUE(employee_id, month_key)
      )
    `);
    // ==========================================
    // 6. EMPLOYEE REQUESTS
    // ==========================================
    console.log("Creating employee_requests table...");
    await connection.execute(`
      CREATE TABLE IF NOT EXISTS employee_requests (
        id VARCHAR(100) PRIMARY KEY,
        type VARCHAR(50) NOT NULL,
        employee_id VARCHAR(50),
        amount DECIMAL(15, 2) NOT NULL,
        reason TEXT,
        repayment_months INT DEFAULT 1,
        repayment_start_month_key VARCHAR(10),
        date_requested DATE,
        date_time TIMESTAMP NULL,
        status VARCHAR(50) DEFAULT 'Pending',
        FOREIGN KEY (employee_id) REFERENCES employees(id) ON DELETE CASCADE
      )
    `);
    // ==========================================
    // 7. REPAYMENT PLANS
    // ==========================================
    console.log("Creating repayment_plans table...");
    await connection.execute(`
      CREATE TABLE IF NOT EXISTS repayment_plans (
        id VARCHAR(100) PRIMARY KEY,
        type VARCHAR(50) NOT NULL,
        employee_id VARCHAR(50),
        amount DECIMAL(15, 2) NOT NULL,
        start_month_key VARCHAR(10) NOT NULL,
        duration_months INT NOT NULL,
        status VARCHAR(50) DEFAULT 'InProgress',
        finished_at_month_key VARCHAR(10),
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (id) REFERENCES employee_requests(id) ON DELETE CASCADE,
        FOREIGN KEY (employee_id) REFERENCES employees(id) ON DELETE CASCADE
      )
    `);
    // ==========================================
    // 8. REPAYMENT INSTALLMENTS
    // ==========================================
    console.log("Creating repayment_installments table...");
    await connection.execute(`
      CREATE TABLE IF NOT EXISTS repayment_installments (
        id INT AUTO_INCREMENT PRIMARY KEY,
        plan_id VARCHAR(100),
        month_key VARCHAR(10) NOT NULL,
        status VARCHAR(50) DEFAULT 'Pending',
        FOREIGN KEY (plan_id) REFERENCES repayment_plans(id) ON DELETE CASCADE,
        UNIQUE(plan_id, month_key)
      )
    `);
    // ==========================================
    // 9. SALARY APPROVALS
    // ==========================================
    console.log("Creating salary_approvals table...");
    await connection.execute(`
      CREATE TABLE IF NOT EXISTS salary_approvals (
        id VARCHAR(100) PRIMARY KEY,
        employee_id VARCHAR(50),
        company VARCHAR(255),
        total_salary DECIMAL(15, 2) DEFAULT 0,
        total_allowance DECIMAL(15, 2) DEFAULT 0,
        total_deduction DECIMAL(15, 2) DEFAULT 0,
        nett_salary DECIMAL(15, 2) DEFAULT 0,
        ot_amount DECIMAL(15, 2) DEFAULT 0,
        pay_period VARCHAR(50),
        date TIMESTAMP NULL,
        status VARCHAR(50) DEFAULT 'Pending',
        fixed_allowance DECIMAL(15, 2) DEFAULT 0,
        target_achievement DECIMAL(15, 2) DEFAULT 0,
        sales_commission DECIMAL(15, 2) DEFAULT 0,
        variable_other DECIMAL(15, 2) DEFAULT 0,
        epf8 DECIMAL(15, 2) DEFAULT 0,
        welfare DECIMAL(15, 2) DEFAULT 0,
        festival_advance DECIMAL(15, 2) DEFAULT 0,
        office_loan DECIMAL(15, 2) DEFAULT 0,
        salary_advance DECIMAL(15, 2) DEFAULT 0,
        gross_salary DECIMAL(15, 2) DEFAULT 0,
        no_pay_amount DECIMAL(15, 2) DEFAULT 0,
        FOREIGN KEY (employee_id) REFERENCES employees(id) ON DELETE NO ACTION
      )
    `);
    // ==========================================
    // 10. USERS (Authentication)
    // ==========================================
    console.log("Creating users table...");
    await connection.execute(`
      CREATE TABLE IF NOT EXISTS users (
        id INT AUTO_INCREMENT PRIMARY KEY,
        username VARCHAR(100) UNIQUE NOT NULL,
        password_hash VARCHAR(255) NOT NULL,
        role VARCHAR(50) DEFAULT 'employee',
        employee_id VARCHAR(50),
        module_access TEXT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (employee_id) REFERENCES employees(id) ON DELETE SET NULL
      )
    `);
    // Ensure module_access exists even if users table was created earlier
    try {
        await connection.execute(`ALTER TABLE users ADD COLUMN module_access TEXT NULL`);
    }
    catch (e) {
        // Ignore if column already exists
        if (e?.code !== "ER_DUP_FIELDNAME")
            throw e;
    }
    // ==========================================
    // 11. ATTENDANCE
    // ==========================================
    console.log("Creating attendance table...");
    await connection.execute(`
      CREATE TABLE IF NOT EXISTS attendance (
        id INT AUTO_INCREMENT PRIMARY KEY,
        employee_id VARCHAR(50),
        record_date DATE NOT NULL,
        clock_in TIME,
        clock_out TIME,
        status VARCHAR(50) DEFAULT 'absent',
        ot_hours DECIMAL(10, 2) DEFAULT 0,
        ot_amount DECIMAL(15, 2) DEFAULT 0,
        late_minutes INT DEFAULT 0,
        early_minutes INT DEFAULT 0,
        day_type VARCHAR(50) DEFAULT 'weekday',
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (employee_id) REFERENCES employees(id) ON DELETE CASCADE,
        UNIQUE(employee_id, record_date)
      )
    `);
    // Ensure day_type exists even if attendance table was created earlier
    try {
        await connection.execute(`ALTER TABLE attendance ADD COLUMN day_type VARCHAR(50) DEFAULT 'weekday'`);
    }
    catch (e) {
        // Ignore if column already exists
        if (e?.code !== "ER_DUP_FIELDNAME")
            throw e;
    }
    // ==========================================
    // 12. LEAVE ALLOCATIONS
    // ==========================================
    console.log("Creating leave_allocations table...");
    await connection.execute(`
      CREATE TABLE IF NOT EXISTS leave_allocations (
        id INT AUTO_INCREMENT PRIMARY KEY,
        employee_id VARCHAR(50),
        year INT NOT NULL,
        annual_leaves DECIMAL(5, 1) DEFAULT 0,
        sick_leaves DECIMAL(5, 1) DEFAULT 0,
        casual_leaves DECIMAL(5, 1) DEFAULT 0,
        half_days DECIMAL(5, 1) DEFAULT 0,
        FOREIGN KEY (employee_id) REFERENCES employees(id) ON DELETE CASCADE,
        UNIQUE(employee_id, year)
      )
    `);
    // ==========================================
    // 13. LEAVE REQUESTS
    // ==========================================
    console.log("Creating leave_requests table...");
    await connection.execute(`
      CREATE TABLE IF NOT EXISTS leave_requests (
        id INT AUTO_INCREMENT PRIMARY KEY,
        employee_id VARCHAR(50),
        type VARCHAR(50) NOT NULL,
        start_date DATE NOT NULL,
        end_date DATE NOT NULL,
        reason TEXT,
        status VARCHAR(50) DEFAULT 'pending',
        no_pay_days DECIMAL(5, 1) DEFAULT 0,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (employee_id) REFERENCES employees(id) ON DELETE CASCADE
      )
    `);
    // ==========================================
    // 14. PROJECTS
    // ==========================================
    console.log("Creating projects table...");
    await connection.execute(`
      CREATE TABLE IF NOT EXISTS projects (
        id INT AUTO_INCREMENT PRIMARY KEY,
        name VARCHAR(255) NOT NULL,
        description TEXT,
        status VARCHAR(50) DEFAULT 'active',
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);
    // ==========================================
    // 15. TEAMS
    // ==========================================
    console.log("Creating teams table...");
    await connection.execute(`
      CREATE TABLE IF NOT EXISTS teams (
        id INT AUTO_INCREMENT PRIMARY KEY,
        name VARCHAR(255) NOT NULL,
        description TEXT,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);
    // ==========================================
    // 16. TEAM MEMBERS (many-to-many)
    // ==========================================
    console.log("Creating team_members table...");
    await connection.execute(`
      CREATE TABLE IF NOT EXISTS team_members (
        team_id INT,
        employee_id VARCHAR(50),
        PRIMARY KEY (team_id, employee_id),
        FOREIGN KEY (team_id) REFERENCES teams(id) ON DELETE CASCADE,
        FOREIGN KEY (employee_id) REFERENCES employees(id) ON DELETE CASCADE
      )
    `);
    // ==========================================
    // 17. TASKS
    // ==========================================
    console.log("Creating tasks table...");
    await connection.execute(`
      CREATE TABLE IF NOT EXISTS tasks (
        id VARCHAR(50) PRIMARY KEY,
        title VARCHAR(255) NOT NULL,
        description TEXT,
        priority VARCHAR(50) DEFAULT 'medium',
        type VARCHAR(50) DEFAULT 'task',
        status VARCHAR(50) DEFAULT 'todo',
        epic VARCHAR(255),
        project_id INT,
        assignee_id VARCHAR(50),
        due_date DATE,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE SET NULL,
        FOREIGN KEY (assignee_id) REFERENCES employees(id) ON DELETE SET NULL
      )
    `);
    // ==========================================
    // 18. ASSETS
    // ==========================================
    console.log("Creating assets table...");
    await connection.execute(`
      CREATE TABLE IF NOT EXISTS assets (
        id INT AUTO_INCREMENT PRIMARY KEY,
        asset_id VARCHAR(100) UNIQUE NULL,
        serial_no VARCHAR(255) NULL,
        name VARCHAR(255) NOT NULL,
        category VARCHAR(100) NOT NULL,
        value DECIMAL(15, 2) DEFAULT 0,
        assigned_type VARCHAR(50) DEFAULT 'unassigned',
        employee_id VARCHAR(50) NULL,
        department VARCHAR(100) NULL,
        status VARCHAR(50) DEFAULT 'available',
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (employee_id) REFERENCES employees(id) ON DELETE SET NULL
      )
    `);
    // Ensure new columns exist for assets if already created
    try {
        await connection.execute(`ALTER TABLE assets ADD COLUMN asset_id VARCHAR(100) UNIQUE NULL`);
    }
    catch (e) {
        if (e?.code !== "ER_DUP_FIELDNAME")
            throw e;
    }
    try {
        await connection.execute(`ALTER TABLE assets ADD COLUMN serial_no VARCHAR(255) NULL`);
    }
    catch (e) {
        if (e?.code !== "ER_DUP_FIELDNAME")
            throw e;
    }
    // ==========================================
    // 19. BIOMETRIC DEVICES
    // ==========================================
    console.log("Creating biometric_devices table...");
    await connection.execute(`
      CREATE TABLE IF NOT EXISTS biometric_devices (
        id INT AUTO_INCREMENT PRIMARY KEY,
        name VARCHAR(100) NOT NULL,
        ip_address VARCHAR(50) NOT NULL,
        port INT DEFAULT 4370,
        status VARCHAR(50) DEFAULT 'disconnected',
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);
    // ==========================================
    // 20. BIOMETRIC USERS MAPPING
    // ==========================================
    console.log("Creating biometric_users table...");
    await connection.execute(`
      CREATE TABLE IF NOT EXISTS biometric_users (
        id INT AUTO_INCREMENT PRIMARY KEY,
        employee_id VARCHAR(50),
        device_uid VARCHAR(50) NOT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (employee_id) REFERENCES employees(id) ON DELETE CASCADE,
        UNIQUE(employee_id),
        UNIQUE(device_uid)
      )
    `);
    // ==========================================
    // 21. RAW DEVICE LOGS (CHECKINOUT)
    // ==========================================
    console.log("Creating checkinout table...");
    // Drop old shift tables to avoid clutter
    try {
        await connection.execute(`DROP TABLE IF EXISTS employee_shifts`);
    }
    catch (e) {
        console.log("Old shift tables drop error ignored", e);
    }
    await connection.execute(`
      CREATE TABLE IF NOT EXISTS checkinout (
        id INT AUTO_INCREMENT PRIMARY KEY,
        employee_id VARCHAR(50) NOT NULL,
        check_time DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
        check_type VARCHAR(1) NULL DEFAULT 'I',
        verify_code INT NULL DEFAULT 0,
        sensor_id VARCHAR(50) NULL,
        FOREIGN KEY (employee_id) REFERENCES employees(id) ON DELETE CASCADE,
        UNIQUE (employee_id, check_time)
      )
    `);
    // ==========================================
    // 22. SCHEDULE CLASS (sch_class)
    // ==========================================
    console.log("Creating sch_class table...");
    await connection.execute(`
      CREATE TABLE IF NOT EXISTS sch_class (
        id INT AUTO_INCREMENT PRIMARY KEY,
        sch_name VARCHAR(100) NOT NULL,
        start_time TIME NOT NULL,
        end_time TIME NOT NULL,
        late_minutes INT NULL DEFAULT 0,
        early_minutes INT NULL DEFAULT 0,
        check_in_time1 TIME NULL,
        check_in_time2 TIME NULL,
        check_out_time1 TIME NULL,
        check_out_time2 TIME NULL,
        color VARCHAR(20) NULL DEFAULT '#16715535',
        auto_bind SMALLINT NULL DEFAULT 1,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);
    // ==========================================
    // 23. SHIFT CYCLES (num_run)
    // ==========================================
    console.log("Creating num_run table...");
    await connection.execute(`
      CREATE TABLE IF NOT EXISTS num_run (
        id INT AUTO_INCREMENT PRIMARY KEY,
        name VARCHAR(100) NOT NULL,
        start_date DATE NULL DEFAULT '1900-01-01',
        end_date DATE NULL DEFAULT '2099-12-31',
        cycle SMALLINT NULL DEFAULT 1,
        units SMALLINT NULL DEFAULT 1,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);
    // ==========================================
    // 24. SHIFT CYCLE DETAILS (num_run_deil)
    // ==========================================
    console.log("Creating num_run_deil table...");
    await connection.execute(`
      CREATE TABLE IF NOT EXISTS num_run_deil (
        num_run_id INT NOT NULL,
        start_time TIME NOT NULL,
        end_time TIME NULL,
        s_days SMALLINT NOT NULL,
        e_days SMALLINT NULL,
        sch_class_id INT NULL,
        FOREIGN KEY (num_run_id) REFERENCES num_run(id) ON DELETE CASCADE,
        FOREIGN KEY (sch_class_id) REFERENCES sch_class(id) ON DELETE CASCADE,
        PRIMARY KEY (num_run_id, s_days, start_time)
      )
    `);
    // ==========================================
    // 25. USER SHIFT ALLOCATION (user_of_run)
    // ==========================================
    console.log("Creating user_of_run table...");
    await connection.execute(`
      CREATE TABLE IF NOT EXISTS user_of_run (
        employee_id VARCHAR(50) NOT NULL,
        num_run_id INT NOT NULL,
        start_date DATE NOT NULL DEFAULT '1900-01-01',
        end_date DATE NOT NULL DEFAULT '2099-12-31',
        order_run INT NULL,
        FOREIGN KEY (employee_id) REFERENCES employees(id) ON DELETE CASCADE,
        FOREIGN KEY (num_run_id) REFERENCES num_run(id) ON DELETE CASCADE,
        PRIMARY KEY (employee_id, num_run_id, start_date, end_date)
      )
    `);
    // ==========================================
    // 26. BIOMETRIC TEMPLATES (biometric_templates)
    // ==========================================
    console.log("Creating biometric_templates table...");
    await connection.execute(`
      CREATE TABLE IF NOT EXISTS biometric_templates (
        id INT AUTO_INCREMENT PRIMARY KEY,
        employee_id VARCHAR(50) NOT NULL,
        finger_id INT NOT NULL,
        template_data TEXT NOT NULL,
        use_type SMALLINT NULL DEFAULT 0,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (employee_id) REFERENCES employees(id) ON DELETE CASCADE,
        UNIQUE(employee_id, finger_id)
      )
    `);
    // ==========================================
    // CREATE DEFAULT ADMIN USER
    // ==========================================
    const [rows] = await connection.execute('SELECT * FROM users WHERE username = "admin"');
    if (rows.length === 0) {
        console.log("Creating default admin user...");
        const defaultPassword = process.env.ADMIN_DEFAULT_PASSWORD || "admin123";
        const passwordHash = await bcryptjs_1.default.hash(defaultPassword, 10);
        await connection.execute("INSERT INTO users (username, password_hash, role) VALUES (?, ?, ?)", ["admin", passwordHash, "admin"]);
        console.log("Admin user created (username: admin).");
    }
    else {
        console.log("Admin user already exists — skipping.");
    }
    console.log("\n✅ Database migration completed successfully!");
    console.log(`   Tables created/verified`);
}
async function migrate() {
    const dbName = process.env.DB_NAME || "flint_hr";
    // Connect without specifying database first to create it if needed
    const rootConnection = await promise_1.default.createConnection({
        host: process.env.DB_HOST || "localhost",
        port: Number(process.env.DB_PORT) || 3306,
        user: process.env.DB_USER || "root",
        password: process.env.DB_PASSWORD || "root",
    });
    console.log(`Creating database '${dbName}' if it doesn't exist...`);
    await rootConnection.execute(`CREATE DATABASE IF NOT EXISTS \`${dbName}\``);
    await rootConnection.end();
    // Now connect to the actual database
    const connection = await promise_1.default.createConnection({
        host: process.env.DB_HOST || "localhost",
        port: Number(process.env.DB_PORT) || 3306,
        user: process.env.DB_USER || "root",
        password: process.env.DB_PASSWORD || "root",
        database: dbName,
    });
    console.log(`Connected to database: ${dbName}`);
    try {
        await runMigrations(connection);
        console.log(`   Database: ${dbName}`);
    }
    catch (error) {
        console.error("❌ Migration failed:", error);
        process.exit(1);
    }
    finally {
        await connection.end();
    }
}
// Only run automatically if executed directly (e.g. from command line)
if (require.main === module) {
    migrate();
}
