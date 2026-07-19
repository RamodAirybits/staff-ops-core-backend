import { Request, Response } from "express";
import { dbPool } from "../config/database";

export const getDashboardStats = async (req: Request, res: Response): Promise<void> => {
  try {
    const [
      empRes,
      deptRes,
      payrollRes,
      assetStatusRes,
      deptDistRes,
      todayBirthdayRes,
      upcomingBirthdayRes,
      pastBirthdayRes,
      attendanceRes,
      leaveRes,
      taskRes,
      genderRes,
      categoryRes
    ] = await Promise.all([
      dbPool.query("SELECT count(id) as total_employees FROM employees WHERE status = 'active'"),
      dbPool.query("SELECT count(DISTINCT department) as total_departments FROM employees WHERE status = 'active' AND department IS NOT NULL AND department != ''"),
      dbPool.query("SELECT SUM(nett_salary) as total_nett, SUM(total_allowance) as total_allowance, SUM(total_deduction) as total_deduction FROM salary_approvals WHERE status = 'Approved'"),
      dbPool.query("SELECT status, count(id) as count, sum(value) as total_value FROM assets GROUP BY status"),
      dbPool.query("SELECT department, count(id) as count FROM employees WHERE status = 'active' AND department IS NOT NULL AND department != '' GROUP BY department ORDER BY count DESC LIMIT 6"),
      dbPool.query(`SELECT id, name, department, dob FROM employees WHERE status = 'active' AND dob IS NOT NULL AND MONTH(dob) = MONTH(CURDATE()) AND DAY(dob) = DAY(CURDATE()) ORDER BY name`),
      dbPool.query(`SELECT id, name, department, dob FROM employees WHERE status = 'active' AND dob IS NOT NULL AND CONCAT(YEAR(CURDATE()), '-', LPAD(MONTH(dob),2,'0'), '-', LPAD(DAY(dob),2,'0')) BETWEEN DATE_ADD(CURDATE(), INTERVAL 1 DAY) AND DATE_ADD(CURDATE(), INTERVAL 30 DAY) ORDER BY CONCAT(LPAD(MONTH(dob),2,'0'), '-', LPAD(DAY(dob),2,'0')) LIMIT 10`),
      dbPool.query(`SELECT id, name, department, dob FROM employees WHERE status = 'active' AND dob IS NOT NULL AND CONCAT(YEAR(CURDATE()), '-', LPAD(MONTH(dob),2,'0'), '-', LPAD(DAY(dob),2,'0')) BETWEEN DATE_SUB(CURDATE(), INTERVAL 30 DAY) AND DATE_SUB(CURDATE(), INTERVAL 1 DAY) ORDER BY CONCAT(LPAD(MONTH(dob),2,'0'), '-', LPAD(DAY(dob),2,'0')) DESC LIMIT 10`),
      dbPool.query(`SELECT DATE_FORMAT(record_date, '%Y-%m-%d') as date, count(id) as count FROM attendance WHERE status = 'present' AND record_date >= DATE_SUB(CURDATE(), INTERVAL 7 DAY) GROUP BY record_date ORDER BY record_date ASC`),
      dbPool.query(`SELECT type, count(id) as count FROM leave_requests GROUP BY type`),
      dbPool.query(`SELECT status, count(id) as count FROM tasks GROUP BY status`),
      dbPool.query(`SELECT gender, count(id) as count FROM employees WHERE status = 'active' GROUP BY gender`),
      dbPool.query(`SELECT category, count(id) as count FROM employees WHERE status = 'active' GROUP BY category`)
    ]);

    const totalEmployees = (empRes as any)[0][0].total_employees;
    const totalDepartments = (deptRes as any)[0][0].total_departments;
    
    const payrollData = (payrollRes as any)[0][0];
    const totalPayroll = payrollData.total_nett || 0;
    const totalAllowances = payrollData.total_allowance || 0;
    const totalDeductions = payrollData.total_deduction || 0;

    const assetStats = (assetStatusRes as any)[0].map((r: any) => ({
      name: r.status,
      value: r.count,
      totalValue: r.total_value || 0
    }));

    const departmentStats = (deptDistRes as any)[0].map((r: any) => ({
      name: r.department,
      value: r.count
    }));

    const attendanceTrends = (attendanceRes as any)[0].map((r: any) => ({ name: r.date, value: r.count }));
    const leaveDistribution = (leaveRes as any)[0].map((r: any) => ({ name: r.type, value: r.count }));
    const taskStatus = (taskRes as any)[0].map((r: any) => ({ name: r.status, value: r.count }));
    const genderDiversity = (genderRes as any)[0].map((r: any) => ({ name: r.gender || 'Unknown', value: r.count }));
    const categoryDistribution = (categoryRes as any)[0].map((r: any) => ({ name: r.category || 'Unknown', value: r.count }));

    res.json({
      totalEmployees,
      totalDepartments,
      totalPayroll,
      allowanceVsDeduction: [
        { name: "Allowances", value: totalAllowances },
        { name: "Deductions", value: totalDeductions }
      ],
      assetStats,
      departmentStats,
      birthdays: {
        today: (todayBirthdayRes as any)[0].map((r: any) => ({ id: r.id, name: r.name, department: r.department, dob: r.dob })),
        upcoming: (upcomingBirthdayRes as any)[0].map((r: any) => ({ id: r.id, name: r.name, department: r.department, dob: r.dob })),
        past: (pastBirthdayRes as any)[0].map((r: any) => ({ id: r.id, name: r.name, department: r.department, dob: r.dob })),
      },
      attendanceTrends,
      leaveDistribution,
      taskStatus,
      genderDiversity,
      categoryDistribution
    });
  } catch (error) {
    console.error("Dashboard Stats error:", error);
    res.status(500).json({ error: "Internal server error fetching dashboard stats" });
  }
};
