import { Router } from "express";
import * as fixedAllowanceController from "../controllers/fixed_allowance.controller";

const router = Router();

router.get("/", fixedAllowanceController.getFixedAllowances);
router.get("/:employee_id", fixedAllowanceController.getFixedAllowance);
router.post("/", fixedAllowanceController.createFixedAllowance);
router.put("/:employee_id", fixedAllowanceController.updateFixedAllowance);
router.delete("/:employee_id", fixedAllowanceController.deleteFixedAllowance);

export default router;
