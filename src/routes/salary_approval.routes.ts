import { Router } from "express";
import * as salaryApprovalController from "../controllers/salary_approval.controller";

const router = Router();

router.get("/", salaryApprovalController.getSalaryApprovals);
router.get("/:id", salaryApprovalController.getSalaryApproval);
router.post("/", salaryApprovalController.createSalaryApproval);
router.put("/:id", salaryApprovalController.updateSalaryApproval);
router.delete("/:id", salaryApprovalController.deleteSalaryApproval);

export default router;
