import { dbPool } from "../config/database";

export interface Employee {
  id: string;
  name: string;
  nic: string;
  department: string;
  role: string;
  salary: number;
  contact: string;
  email?: string;
  join_date: string;
  status: string;
  company: string;
  bankName?: string;
  bankBranch?: string;
  bankAccountNo?: string;
}

function formatDateForSql(value: any): string | null {
  if (!value) return null;
  if (value instanceof Date) {
    return `${value.getFullYear()}-${String(value.getMonth() + 1).padStart(2, '0')}-${String(value.getDate()).padStart(2, '0')}`;
  }
  if (typeof value === "string") {
    if (value.includes("T")) {
      return value.split("T")[0];
    }
    return value;
  }
  return null;
}

const mapEmployee = (e: any) => ({
  ...e,
  join_date: formatDateForSql(e.join_date),
  joinDate: formatDateForSql(e.join_date),
  dob: formatDateForSql(e.dob),
  intern_end_date: formatDateForSql(e.intern_end_date),
  internEndDate: formatDateForSql(e.intern_end_date),
  maritalStatus: e.marital_status,
  taxId: e.tax_id,
  socialInsurance: e.social_insurance,
  healthInsurance: e.health_insurance,
  postCode: e.post_code,
  emergencyName: e.emergency_name,
  emergencyPhone: e.emergency_phone,
  emergencyRelation: e.emergency_relation,
  lineManager: e.line_manager,
  otEnabled: e.ot_enabled === 1 || e.ot_enabled === true,
  earlyOtEnabled: e.early_ot_enabled !== 0 && e.early_ot_enabled !== false,
  eveningOtEnabled: e.evening_ot_enabled !== 0 && e.evening_ot_enabled !== false,
  epfEnabled: e.epf_enabled !== 0 && e.epf_enabled !== false,
  epfNo: e.epf_no,
  etfNo: e.etf_no,
  shiftId: e.shift_id,
  saturdayShiftId: e.saturday_shift_id,
  sundayShiftId: e.sunday_shift_id,
  nameWithInitials: e.name_with_initials,
  nickname: e.nickname,
  category: e.category || 'office',
  employeeType: e.employee_type || 'Permanent',
  internPeriodMonths: e.intern_period_months || null,
  profilePhoto: e.profile_photo,
  bankName: e.bank_name,
  bankBranch: e.bank_branch,
  bankAccountNo: e.bank_account_no,
});


export async function getAllEmployees() {
  const [rows] = await dbPool.query("SELECT * FROM employees WHERE status != 'deleted' ORDER BY id ASC");
  return (rows as any[]).map(mapEmployee);
}

// Lightweight version for list/table views — avoids fetching large columns (profile_photo, address, etc.)
export async function getAllEmployeesSummary() {
  const [rows] = await dbPool.query(`
    SELECT id, name, name_with_initials, nickname, nic, department, role, status,
           salary, join_date, employee_type, category, office, company, email, contact,
           shift_id, ot_enabled, epf_enabled, epf_no, etf_no
    FROM employees
    WHERE status != 'deleted'
    ORDER BY id ASC
  `);
  return (rows as any[]).map(mapEmployee);
}

export async function getEmployeeById(id: string) {
  const [rows] = await dbPool.query("SELECT * FROM employees WHERE id = ?", [id]);
  const employees = rows as any[];
  return employees.length > 0 ? mapEmployee(employees[0]) : null;
}


export async function createEmployee(employee: Partial<any>) {
  const {
    id, name, nic, department, role, salary, contact, email, join_date, joinDate, status, company,
    gender, dob, maritalStatus, nationality, taxId, socialInsurance, healthInsurance,
    address, country, state, city, postCode, emergencyName, emergencyPhone, emergencyRelation,
    office, lineManager, otEnabled, earlyOtEnabled, eveningOtEnabled, epfEnabled, epfNo, epf_no, etfNo, etf_no, shiftId, shift_id, saturdayShiftId, saturday_shift_id, sundayShiftId, sunday_shift_id,
    nameWithInitials, name_with_initials, nickname, category,
    employeeType, intern_period_months, internPeriodMonths, intern_end_date, internEndDate, profilePhoto, profile_photo,
    bankName, bank_name, bankBranch, bank_branch, bankAccountNo, bank_account_no
  } = employee;

  const formattedJoinDate = formatDateForSql(join_date || joinDate);
  const formattedDob = formatDateForSql(dob);
  const formattedInternEndDate = formatDateForSql(intern_end_date || internEndDate);
  const valNameWithInitials = nameWithInitials !== undefined ? nameWithInitials : name_with_initials;
  const valInternPeriod = internPeriodMonths !== undefined ? internPeriodMonths : (intern_period_months || null);

  await dbPool.query(
    `INSERT INTO employees (
      id, name, name_with_initials, nickname, nic, department, role, salary, contact, email, join_date, status, company,
      gender, dob, marital_status, nationality, tax_id, social_insurance, health_insurance,
      address, country, state, city, post_code, emergency_name, emergency_phone, emergency_relation,
      office, line_manager, ot_enabled, early_ot_enabled, evening_ot_enabled, epf_enabled, epf_no, etf_no, shift_id, saturday_shift_id, sunday_shift_id, category, employee_type, intern_period_months, intern_end_date, profile_photo,
      bank_name, bank_branch, bank_account_no
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      id, name, valNameWithInitials || null, nickname || null, nic, department, role, salary || 0, contact, email || null, formattedJoinDate, status || "active", company,
      gender || 'Male', formattedDob, maritalStatus || '-', nationality || 'Sri Lankan', taxId || '-', socialInsurance || '-', healthInsurance || 'Company Insurance',
      address || null, country || 'Sri Lanka', state || 'Western Province', city || 'Colombo', postCode || '00100', emergencyName || null, emergencyPhone || null, emergencyRelation || null,
      office || 'Head Office', lineManager || null, otEnabled !== undefined ? (otEnabled ? 1 : 0) : 1,
      earlyOtEnabled !== undefined ? (earlyOtEnabled ? 1 : 0) : 1,
      eveningOtEnabled !== undefined ? (eveningOtEnabled ? 1 : 0) : 1,
      epfEnabled !== undefined ? (epfEnabled ? 1 : 0) : 1,
      epfNo || epf_no || null,
      etfNo || etf_no || null,
      shiftId || shift_id || null,
      saturdayShiftId || saturday_shift_id || null,
      sundayShiftId || sunday_shift_id || null,
      category || 'office',
      employeeType || 'Permanent', valInternPeriod, formattedInternEndDate, profilePhoto || profile_photo || null,
      bankName || bank_name || null,
      bankBranch || bank_branch || null,
      bankAccountNo || bank_account_no || null
    ].map(v => v === undefined ? null : v)
  );
  return { id, ...employee };
}

export async function updateEmployee(id: string, employee: Partial<any>) {
  const {
    name, nic, department, role, salary, contact, email, join_date, joinDate, status, company,
    gender, dob, maritalStatus, nationality, taxId, socialInsurance, healthInsurance,
    address, country, state, city, postCode, emergencyName, emergencyPhone, emergencyRelation,
    office, lineManager, otEnabled, earlyOtEnabled, eveningOtEnabled, epfEnabled, epfNo, epf_no, etfNo, etf_no, shiftId, shift_id, saturdayShiftId, saturday_shift_id, sundayShiftId, sunday_shift_id,
    nameWithInitials, name_with_initials, nickname, category,
    employeeType, intern_period_months, internPeriodMonths, intern_end_date, internEndDate, profilePhoto, profile_photo,
    bankName, bank_name, bankBranch, bank_branch, bankAccountNo, bank_account_no
  } = employee;

  const formattedJoinDate = formatDateForSql(join_date || joinDate);
  const formattedDob = formatDateForSql(dob);
  const formattedInternEndDate = formatDateForSql(intern_end_date || internEndDate);
  const valNameWithInitials = nameWithInitials !== undefined ? nameWithInitials : name_with_initials;
  const valInternPeriod = internPeriodMonths !== undefined ? internPeriodMonths : (intern_period_months !== undefined ? intern_period_months : undefined);

  const otEnabledVal = otEnabled !== undefined ? (otEnabled ? 1 : 0) : undefined;
  const earlyOtEnabledVal = earlyOtEnabled !== undefined ? (earlyOtEnabled ? 1 : 0) : undefined;
  const eveningOtEnabledVal = eveningOtEnabled !== undefined ? (eveningOtEnabled ? 1 : 0) : undefined;
  const epfEnabledVal = epfEnabled !== undefined ? (epfEnabled ? 1 : 0) : undefined;

  const epfNoVal = epfNo !== undefined ? (epfNo === "" ? null : epfNo) : (epf_no === "" ? null : epf_no);
  const etfNoVal = etfNo !== undefined ? (etfNo === "" ? null : etfNo) : (etf_no === "" ? null : etf_no);
  const shiftIdVal = shiftId !== undefined ? (shiftId === "" ? null : shiftId) : (shift_id === "" ? null : shift_id);
  const satShiftIdVal = saturdayShiftId !== undefined ? (saturdayShiftId === "" ? null : saturdayShiftId) : (saturday_shift_id === "" ? null : saturday_shift_id);
  const sunShiftIdVal = sundayShiftId !== undefined ? (sundayShiftId === "" ? null : sundayShiftId) : (sunday_shift_id === "" ? null : sunday_shift_id);

  await dbPool.query(
    `UPDATE employees SET 
      name = COALESCE(?, name), 
      name_with_initials = COALESCE(?, name_with_initials),
      nickname = COALESCE(?, nickname),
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
      line_manager = COALESCE(?, line_manager),
      ot_enabled = COALESCE(?, ot_enabled),
      early_ot_enabled = COALESCE(?, early_ot_enabled),
      evening_ot_enabled = COALESCE(?, evening_ot_enabled),
      epf_enabled = COALESCE(?, epf_enabled),
      epf_no = COALESCE(?, epf_no),
      etf_no = COALESCE(?, etf_no),
      shift_id = COALESCE(?, shift_id),
      saturday_shift_id = COALESCE(?, saturday_shift_id),
      sunday_shift_id = COALESCE(?, sunday_shift_id),
      category = COALESCE(?, category),
      employee_type = COALESCE(?, employee_type),
      intern_period_months = COALESCE(?, intern_period_months),
      intern_end_date = COALESCE(?, intern_end_date),
      profile_photo = COALESCE(?, profile_photo),
      bank_name = COALESCE(?, bank_name),
      bank_branch = COALESCE(?, bank_branch),
      bank_account_no = COALESCE(?, bank_account_no)
    WHERE id = ?`,
    [
      name, valNameWithInitials, nickname, nic, department, role, salary, contact, email, formattedJoinDate, status, company,
      gender, formattedDob, maritalStatus, nationality, taxId, socialInsurance, healthInsurance,
      address, country, state, city, postCode, emergencyName, emergencyPhone, emergencyRelation,
      office, lineManager, otEnabledVal, earlyOtEnabledVal, eveningOtEnabledVal, epfEnabledVal, epfNoVal, etfNoVal, shiftIdVal, satShiftIdVal, sunShiftIdVal, category,
      employeeType, valInternPeriod, formattedInternEndDate, profilePhoto || profile_photo,
      bankName || bank_name, bankBranch || bank_branch, bankAccountNo || bank_account_no,
      id
    ].map(v => v === undefined ? null : v)
  );
  return { id, ...employee };
}

export async function deleteEmployee(id: string) {
  await dbPool.query("UPDATE employees SET status = 'deleted' WHERE id = ?", [id]);
  return { id };
}

export async function getPromotionPlans() {
  const [rows] = await dbPool.query(`
    SELECT pp.id, pp.employee_id, pp.current_grade AS current_role, 
           pp.proposed_grade AS new_role, pp.proposed_salary AS new_salary, 
           pp.proposed_salary AS current_salary,
           pp.created_at AS planned_date, pp.status, pp.notes,
           e.name AS employeeName, e.salary AS currentSalary
    FROM tbl_promotion_pipelines pp
    JOIN employees e ON pp.employee_id = e.id
    WHERE pp.tenant_id = current_tenant_id()
    ORDER BY pp.created_at ASC
  `);
  return rows;
}

export async function createPromotionPlan(plan: any) {
  const { employeeId, currentRole, newRole, currentSalary, newSalary, plannedDate, notes } = plan;
  // Fetch current grade for reference
  const [empRows]: any = await dbPool.query(`SELECT current_grade, salary FROM employees WHERE id = ?`, [employeeId]);
  const currentGrade = empRows.length > 0 ? empRows[0].current_grade : (currentRole || 'G3');
  const salary = newSalary || (empRows.length > 0 ? empRows[0].salary : 0);
  
  const [result] = await dbPool.query(
    `INSERT INTO tbl_promotion_pipelines (employee_id, current_grade, proposed_grade, proposed_salary, status, notes, tenant_id)
     VALUES (?, ?, ?, ?, 'Pending Manager', ?, current_tenant_id())`,
    [employeeId, currentGrade, newRole || 'G4', salary, notes]
  );
  return { id: (result as any).insertId, ...plan };
}

export async function updatePromotionPlan(id: number, plan: any) {
  const { status, notes, newRole, newSalary } = plan;
  // Map old status values to new ENUM
  const mappedStatus = status === 'Completed' ? 'Approved' : (status || null);
  
  await dbPool.query(
    `UPDATE tbl_promotion_pipelines SET 
      status = COALESCE(?, status), 
      notes = COALESCE(?, notes),
      proposed_grade = COALESCE(?, proposed_grade),
      proposed_salary = COALESCE(?, proposed_salary)
     WHERE id = ? AND tenant_id = current_tenant_id()`,
    [mappedStatus, notes, newRole, newSalary, id]
  );

  if (status === 'Approved' || status === 'Completed') {
    const [plans] = await dbPool.query("SELECT * FROM tbl_promotion_pipelines WHERE id = ?", [id]);
    if ((plans as any[]).length > 0) {
      const p = (plans as any[])[0];
      await dbPool.query(
        "UPDATE employees SET role = ?, salary = ?, current_grade = ? WHERE id = ?",
        [p.proposed_grade, p.proposed_salary, p.proposed_grade, p.employee_id]
      );
    }
  }

  return { id, ...plan };
}

export async function deletePromotionPlan(id: number) {
  await dbPool.query("DELETE FROM tbl_promotion_pipelines WHERE id = ? AND tenant_id = current_tenant_id()", [id]);
  return { id };
}
