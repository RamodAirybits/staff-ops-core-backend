"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getAllEmployees = getAllEmployees;
exports.getEmployeeById = getEmployeeById;
exports.createEmployee = createEmployee;
exports.updateEmployee = updateEmployee;
exports.deleteEmployee = deleteEmployee;
const database_1 = require("../config/database");
const mapEmployee = (e) => ({
    ...e,
    joinDate: e.join_date,
    maritalStatus: e.marital_status,
    taxId: e.tax_id,
    socialInsurance: e.social_insurance,
    healthInsurance: e.health_insurance,
    postCode: e.post_code,
    emergencyName: e.emergency_name,
    emergencyPhone: e.emergency_phone,
    emergencyRelation: e.emergency_relation,
    lineManager: e.line_manager,
});
async function getAllEmployees() {
    const [rows] = await database_1.dbPool.query("SELECT * FROM employees WHERE status != 'deleted' ORDER BY id ASC");
    return rows.map(mapEmployee);
}
async function getEmployeeById(id) {
    const [rows] = await database_1.dbPool.query("SELECT * FROM employees WHERE id = ?", [id]);
    const employees = rows;
    return employees.length > 0 ? mapEmployee(employees[0]) : null;
}
function formatDateForSql(value) {
    if (!value)
        return null;
    if (value instanceof Date) {
        return value.toISOString().substring(0, 10);
    }
    if (typeof value === "string") {
        if (value.includes("T")) {
            return value.split("T")[0];
        }
        return value;
    }
    return null;
}
async function createEmployee(employee) {
    const { id, name, nic, department, role, salary, contact, email, join_date, joinDate, status, company, gender, dob, maritalStatus, nationality, taxId, socialInsurance, healthInsurance, address, country, state, city, postCode, emergencyName, emergencyPhone, emergencyRelation, office, lineManager } = employee;
    const formattedJoinDate = formatDateForSql(join_date || joinDate);
    const formattedDob = formatDateForSql(dob);
    await database_1.dbPool.query(`INSERT INTO employees (
      id, name, nic, department, role, salary, contact, email, join_date, status, company,
      gender, dob, marital_status, nationality, tax_id, social_insurance, health_insurance,
      address, country, state, city, post_code, emergency_name, emergency_phone, emergency_relation,
      office, line_manager
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`, [
        id, name, nic, department, role, salary || 0, contact, email || null, formattedJoinDate, status || "active", company,
        gender || 'Male', formattedDob, maritalStatus || '-', nationality || 'Sri Lankan', taxId || '-', socialInsurance || '-', healthInsurance || 'Company Insurance',
        address || null, country || 'Sri Lanka', state || 'Western Province', city || 'Colombo', postCode || '00100', emergencyName || null, emergencyPhone || null, emergencyRelation || null,
        office || 'Head Office', lineManager || null
    ].map(v => v === undefined ? null : v));
    return { id, ...employee };
}
async function updateEmployee(id, employee) {
    const { name, nic, department, role, salary, contact, email, join_date, joinDate, status, company, gender, dob, maritalStatus, nationality, taxId, socialInsurance, healthInsurance, address, country, state, city, postCode, emergencyName, emergencyPhone, emergencyRelation, office, lineManager } = employee;
    const formattedJoinDate = formatDateForSql(join_date || joinDate);
    const formattedDob = formatDateForSql(dob);
    // Only update fields that are explicitly provided or fallback to existing logic if needed.
    // We'll update everything provided from the form.
    await database_1.dbPool.query(`UPDATE employees SET 
      name = COALESCE(?, name), 
      nic = COALESCE(?, nic), 
      department = COALESCE(?, department), 
      role = COALESCE(?, role), 
      salary = COALESCE(?, salary), 
      contact = COALESCE(?, contact), 
      email = COALESCE(?, email), 
      join_date = COALESCE(?, join_date), 
      status = COALESCE(?, status), 
      company = COALESCE(?, company),
      gender = COALESCE(?, gender),
      dob = COALESCE(?, dob),
      marital_status = COALESCE(?, marital_status),
      nationality = COALESCE(?, nationality),
      tax_id = COALESCE(?, tax_id),
      social_insurance = COALESCE(?, social_insurance),
      health_insurance = COALESCE(?, health_insurance),
      address = COALESCE(?, address),
      country = COALESCE(?, country),
      state = COALESCE(?, state),
      city = COALESCE(?, city),
      post_code = COALESCE(?, post_code),
      emergency_name = COALESCE(?, emergency_name),
      emergency_phone = COALESCE(?, emergency_phone),
      emergency_relation = COALESCE(?, emergency_relation),
      office = COALESCE(?, office),
      line_manager = COALESCE(?, line_manager)
    WHERE id = ?`, [
        name, nic, department, role, salary, contact, email, formattedJoinDate, status, company,
        gender, formattedDob, maritalStatus, nationality, taxId, socialInsurance, healthInsurance,
        address, country, state, city, postCode, emergencyName, emergencyPhone, emergencyRelation,
        office, lineManager,
        id
    ].map(v => v === undefined ? null : v));
    return { id, ...employee };
}
async function deleteEmployee(id) {
    await database_1.dbPool.query("UPDATE employees SET status = 'deleted' WHERE id = ?", [id]);
    return { id };
}
