import { Router } from "express";
import * as variableAllowanceController from "../controllers/variable_allowance.controller";

const router = Router();

router.get("/", variableAllowanceController.getVariableAllowances);
router.get("/:id", variableAllowanceController.getVariableAllowance);
router.post("/", variableAllowanceController.createVariableAllowance);
router.put("/:id", variableAllowanceController.updateVariableAllowance);
router.delete("/:id", variableAllowanceController.deleteVariableAllowance);

export default router;
