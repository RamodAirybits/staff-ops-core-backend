"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const auth_routes_1 = __importDefault(require("./auth.routes"));
const attendance_routes_1 = __importDefault(require("./attendance.routes"));
const leave_routes_1 = __importDefault(require("./leave.routes"));
const health_routes_1 = __importDefault(require("./health.routes"));
const employee_routes_1 = __importDefault(require("./employee.routes"));
const fixed_allowance_routes_1 = __importDefault(require("./fixed_allowance.routes"));
const variable_allowance_routes_1 = __importDefault(require("./variable_allowance.routes"));
const ot_record_routes_1 = __importDefault(require("./ot_record.routes"));
const deduction_routes_1 = __importDefault(require("./deduction.routes"));
const employee_request_routes_1 = __importDefault(require("./employee_request.routes"));
const repayment_plan_routes_1 = __importDefault(require("./repayment_plan.routes"));
const repayment_installment_routes_1 = __importDefault(require("./repayment_installment.routes"));
const salary_approval_routes_1 = __importDefault(require("./salary_approval.routes"));
const assets_routes_1 = __importDefault(require("./assets.routes"));
const project_routes_1 = __importDefault(require("./project.routes"));
const team_routes_1 = __importDefault(require("./team.routes"));
const task_routes_1 = __importDefault(require("./task.routes"));
const dashboard_routes_1 = __importDefault(require("./dashboard.routes"));
const admin_users_routes_1 = __importDefault(require("./admin_users.routes"));
const apiRouter = (0, express_1.Router)();
apiRouter.get("/", (_req, res) => {
    res.json({
        message: "Welcome to Staff Ops API",
        docsHint: "Add your feature routes under /api",
        frontendHint: "Configure frontend API base URL to this backend server",
    });
});
apiRouter.use("/health", health_routes_1.default);
apiRouter.use("/employees", employee_routes_1.default);
apiRouter.use("/fixed-allowances", fixed_allowance_routes_1.default);
apiRouter.use("/variable-allowances", variable_allowance_routes_1.default);
apiRouter.use("/ot-records", ot_record_routes_1.default);
apiRouter.use("/deductions", deduction_routes_1.default);
apiRouter.use("/employee-requests", employee_request_routes_1.default);
apiRouter.use("/repayment-plans", repayment_plan_routes_1.default);
apiRouter.use("/repayment-installments", repayment_installment_routes_1.default);
apiRouter.use("/salary-approvals", salary_approval_routes_1.default);
apiRouter.use("/auth", auth_routes_1.default);
apiRouter.use("/attendance", attendance_routes_1.default);
apiRouter.use("/leaves", leave_routes_1.default);
apiRouter.use("/assets", assets_routes_1.default);
apiRouter.use("/projects", project_routes_1.default);
apiRouter.use("/teams", team_routes_1.default);
apiRouter.use("/tasks", task_routes_1.default);
apiRouter.use("/dashboard", dashboard_routes_1.default);
apiRouter.use("/admin", admin_users_routes_1.default);
exports.default = apiRouter;
