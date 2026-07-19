import { dbPool } from "../config/database";
import { env } from "../config/env";

// ─── Build live HR context from the database ────────────────────────────────
export async function buildHRContext(): Promise<string> {
  const now = new Date();
  const monthKey = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;

  const sections: string[] = [];

  // ── 1. Employees ──
  try {
    const [emps]: any = await dbPool.query(
      "SELECT id, name, department, role, salary, employment_type, status FROM employees WHERE status = 'active' ORDER BY name ASC"
    );
    if (emps?.length) {
      const empLines = (emps as any[]).map(
        (e: any) =>
          `  - ${e.name} (ID: ${e.id}) | Dept: ${e.department ?? "—"} | Role: ${e.role ?? "—"} | Basic Salary: Rs.${Number(e.salary).toLocaleString()} | Type: ${e.employment_type ?? "Permanent"}`
      );
      sections.push(`## Active Employees (${emps.length} total)\n${empLines.join("\n")}`);
    }
  } catch {}

  // ── 2. Current month deductions ──
  try {
    const [deds]: any = await dbPool.query(
      "SELECT d.employee_id, e.name, d.epf8, d.welfare, d.no_pay_amount, d.late_deduction, d.late_minutes, d.salary_advance, d.office_loan, d.festival_advance, d.waive_late FROM deductions d LEFT JOIN employees e ON d.employee_id = e.id WHERE d.month_key = ?",
      [monthKey]
    );
    if (deds?.length) {
      const dedLines = (deds as any[]).map((d: any) => {
        const total =
          Number(d.epf8) + Number(d.welfare) + Number(d.no_pay_amount) +
          Number(d.late_deduction) + Number(d.salary_advance) +
          Number(d.office_loan) + Number(d.festival_advance);
        return `  - ${d.name ?? d.employee_id}: EPF=Rs.${d.epf8}, Welfare=Rs.${d.welfare}, NoPay=Rs.${d.no_pay_amount}, Late=Rs.${d.late_deduction}(${d.late_minutes}mins${d.waive_late ? " WAIVED" : ""}), SalAdv=Rs.${d.salary_advance}, Loan=Rs.${d.office_loan}, FestAdv=Rs.${d.festival_advance}, Total=Rs.${Math.round(total)}`;
      });
      sections.push(`## Deductions for ${monthKey}\n${dedLines.join("\n")}`);
    }
  } catch {}

  // ── 3. Attendance / Late summary ──
  try {
    const [att]: any = await dbPool.query(
      "SELECT a.employee_id, e.name, a.total_late_minutes, a.total_ot_hours, a.total_ot_amount FROM attendance_monthly_summary a LEFT JOIN employees e ON a.employee_id = e.id WHERE a.month_key = ?",
      [monthKey]
    );
    if (att?.length) {
      const attLines = (att as any[]).map(
        (a: any) =>
          `  - ${a.name ?? a.employee_id}: Late=${a.total_late_minutes ?? 0} mins, OT=${a.total_ot_hours ?? 0}h (Rs.${a.total_ot_amount ?? 0})`
      );
      sections.push(`## Attendance Summary for ${monthKey}\n${attLines.join("\n")}`);
    }
  } catch {}

  // ── 4. Leave summary ──
  try {
    const [leaves]: any = await dbPool.query(
      "SELECT l.employee_id, e.name, l.leave_type, l.total_days, l.no_pay_days FROM leave_monthly_summary l LEFT JOIN employees e ON l.employee_id = e.id WHERE l.month_key = ?",
      [monthKey]
    );
    if (leaves?.length) {
      const leaveLines = (leaves as any[]).map(
        (l: any) =>
          `  - ${l.name ?? l.employee_id}: ${l.leave_type} = ${l.total_days} days (No-pay: ${l.no_pay_days ?? 0})`
      );
      sections.push(`## Leave Summary for ${monthKey}\n${leaveLines.join("\n")}`);
    }
  } catch {}

  // ── 5. Active loans/advances ──
  try {
    const [plans]: any = await dbPool.query(
      "SELECT rp.id, e.name, rp.type, rp.amount, rp.duration_months, rp.start_month_key, rp.status FROM repayment_plans rp LEFT JOIN employees e ON rp.employee_id = e.id WHERE rp.status != 'Completed' ORDER BY rp.created_at DESC LIMIT 50"
    );
    if (plans?.length) {
      const planLines = (plans as any[]).map(
        (p: any) =>
          `  - ${p.name}: ${p.type} of Rs.${p.amount} over ${p.duration_months} months, start ${p.start_month_key}, status: ${p.status}`
      );
      sections.push(`## Active Loans & Advances\n${planLines.join("\n")}`);
    }
  } catch {}

  // ── 6. Approved salary payroll ──
  try {
    const [approvals]: any = await dbPool.query(
      "SELECT sa.employee_id, e.name, sa.total_salary, sa.total_allowance, sa.total_deduction, sa.nett_salary, sa.pay_period, sa.status FROM salary_approvals sa LEFT JOIN employees e ON sa.employee_id = e.id WHERE sa.status = 'Approved' ORDER BY sa.created_at DESC LIMIT 30"
    );
    if (approvals?.length) {
      const apLines = (approvals as any[]).map(
        (a: any) =>
          `  - ${a.name ?? a.employee_id} (${a.pay_period}): Basic=Rs.${a.total_salary}, Allowances=Rs.${a.total_allowance}, Deductions=Rs.${a.total_deduction}, Net=Rs.${a.nett_salary}`
      );
      sections.push(`## Recent Approved Payroll\n${apLines.join("\n")}`);
    }
  } catch {}

  return sections.join("\n\n");
}

// ─── HR System Policy Context ────────────────────────────────────────────────
export const HR_POLICY_CONTEXT = `
You are an intelligent HR Assistant for Flint Engineering (Pvt) Ltd's staff management system called "Staff Ops".
You have access to live employee, payroll, attendance, deductions, leave, and loan data.

## HR Policies & Calculation Rules

### EPF (Employees' Provident Fund)
- Employee contribution: 8% of basic salary (deducted from salary)
- Employer contribution: 12% of basic salary (borne by company)
- Interns are exempt from EPF.
- Can be disabled per employee.

### ETF (Employees' Trust Fund)
- Employer pays 3% of basic salary to ETF.

### Welfare Deduction
- Standard welfare deduction: Rs.500/month per employee.
- Can be customised per employee.

### Late Deduction Formula
- Per minute rate = Basic Salary / (Days in Month × Shift Hours × 60)
- Late Deduction = Late Minutes × Per Minute Rate
- Late deductions can be waived by HR managers.

### No-Pay Leave
- No-pay deduction = Basic Salary / Days in Month × No-Pay Days
- Only applies when approved leave exceeds the employee's entitlement.

### Net Salary Formula
- Gross = Basic Salary + Allowances + OT
- Total Deductions = EPF(8%) + Welfare + Late Deduction + No-Pay + Festival Advance + Office Loan + Salary Advance
- Net Salary = Gross - Total Deductions

### Advances & Loans
- Festival Advance: lump sum repaid over specified months
- Office Loan: company loan repaid monthly
- Salary Advance: advance on salary repaid over months

### Leave Types
- Annual Leave, Medical Leave, Casual Leave, No-Pay Leave

Respond helpfully, concisely, and accurately. When referencing employee data, use names not IDs where possible.
If asked about a specific employee, look them up in the data provided.
Always show currency as Rs. (Sri Lankan Rupees).
`;

// ─── Call Google Gemini API ──────────────────────────────────────────────────
export async function chatWithGemini(
  messages: Array<{ role: "user" | "assistant"; content: string }>,
  liveContext: string
): Promise<string> {
  const apiKey = env.geminiApiKey;
  if (!apiKey) {
    throw new Error("GEMINI_API_KEY is not set in backend .env");
  }

  const systemPrompt = `${HR_POLICY_CONTEXT}\n\n## Live HR Data (as of now)\n${liveContext || "No live data available."}`;

  // Convert messages to Gemini format
  const geminiContents = messages.map((m) => ({
    role: m.role === "assistant" ? "model" : "user",
    parts: [{ text: m.content }],
  }));

  // Prepend system instruction as first user message if no history
  const body = {
    system_instruction: {
      parts: [{ text: systemPrompt }],
    },
    contents: geminiContents,
    generationConfig: {
      temperature: 0.4,
      maxOutputTokens: 1024,
    },
  };

  const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${apiKey}`;

  const resp = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });

  if (!resp.ok) {
    const errText = await resp.text();
    throw new Error(`Gemini API error ${resp.status}: ${errText}`);
  }

  const data: any = await resp.json();
  const text = data?.candidates?.[0]?.content?.parts?.[0]?.text;
  if (!text) throw new Error("Empty response from Gemini");
  return text;
}
