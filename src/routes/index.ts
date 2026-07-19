import { Router } from "express";
import authRouter from "./auth.routes";
import attendanceRouter from "./attendance.routes";
import leaveRouter from "./leave.routes";
import healthRouter from "./health.routes";
import employeeRouter from "./employee.routes";
import fixedAllowanceRouter from "./fixed_allowance.routes";
import variableAllowanceRouter from "./variable_allowance.routes";
import otRecordRouter from "./ot_record.routes";
import deductionRouter from "./deduction.routes";
import employeeRequestRouter from "./employee_request.routes";
import repaymentPlanRouter from "./repayment_plan.routes";
import repaymentInstallmentRouter from "./repayment_installment.routes";
import salaryApprovalRouter from "./salary_approval.routes";
import assetsRouter from "./assets.routes";
import projectRouter from "./project.routes";
import teamRouter from "./team.routes";
import taskRouter from "./task.routes";
import dashboardRouter from "./dashboard.routes";
import adminUsersRouter from "./admin_users.routes";
import biometricRouter from "./biometric.routes";
import shiftRouter from "./shift.routes";
import holidayRouter from "./holiday.routes";
import notificationRouter from "./notification.routes";
import gatePassRouter from "./gatepass.routes";
import tenantRouter from "./tenant.routes";
import aiRouter from "./ai.routes";
import promotionRouter from "./promotion.routes";

const apiRouter = Router();

apiRouter.get("/", (_req, res) => {
  res.json({
    message: "Welcome to Staff Ops API",
    docsHint: "Add your feature routes under /api",
    frontendHint: "Configure frontend API base URL to this backend server",
  });
});

// ─── Dev-only: force reprocess attendance ───
if (process.env.NODE_ENV !== "production") {
  apiRouter.get("/force-reprocess", async (req, res) => {
    try {
      const { processCheckinoutToAttendance } = await import("../services/zkteco.service");
      const date = (req.query.date as string) || new Date().toISOString().split("T")[0];
      const result = await processCheckinoutToAttendance(date);
      res.json({ success: true, date, result });
    } catch (err: any) {
      res.json({ success: false, error: err.message });
    }
  });
}

apiRouter.use("/auth", authRouter);

apiRouter.use("/health", healthRouter);
apiRouter.use("/employees", employeeRouter);
apiRouter.use("/fixed-allowances", fixedAllowanceRouter);
apiRouter.use("/variable-allowances", variableAllowanceRouter);
apiRouter.use("/ot-records", otRecordRouter);
apiRouter.use("/deductions", deductionRouter);
apiRouter.use("/employee-requests", employeeRequestRouter);
apiRouter.use("/repayment-plans", repaymentPlanRouter);
apiRouter.use("/repayment-installments", repaymentInstallmentRouter);
apiRouter.use("/salary-approvals", salaryApprovalRouter);
apiRouter.use("/attendance", attendanceRouter);
apiRouter.use("/leaves", leaveRouter);
apiRouter.use("/assets", assetsRouter);
apiRouter.use("/projects", projectRouter);
apiRouter.use("/teams", teamRouter);
apiRouter.use("/tasks", taskRouter);
apiRouter.use("/dashboard", dashboardRouter);
apiRouter.use("/admin", adminUsersRouter);
apiRouter.use("/biometrics", biometricRouter);
apiRouter.use("/shifts", shiftRouter);
apiRouter.use("/holidays", holidayRouter);
apiRouter.use("/notifications", notificationRouter);
apiRouter.use("/gate-passes", gatePassRouter);
apiRouter.use("/tenants", tenantRouter);
apiRouter.use("/ai", aiRouter);
apiRouter.use("/promotions", promotionRouter);

export default apiRouter;
