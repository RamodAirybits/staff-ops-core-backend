import { Router } from "express";
import * as repaymentPlanController from "../controllers/repayment_plan.controller";

const router = Router();

router.get("/", repaymentPlanController.getRepaymentPlans);
router.get("/:id", repaymentPlanController.getRepaymentPlan);
router.post("/", repaymentPlanController.createRepaymentPlan);
router.put("/:id", repaymentPlanController.updateRepaymentPlan);
router.delete("/:id", repaymentPlanController.deleteRepaymentPlan);

export default router;
