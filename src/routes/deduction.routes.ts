import { Router } from "express";
import * as deductionController from "../controllers/deduction.controller";

const router = Router();

router.get("/", deductionController.getDeductions);

router.post("/bulk-waive-late", deductionController.bulkWaiveAllLate);
router.patch("/waive/:employeeId/:monthKey", deductionController.toggleWaiveLate);
router.get("/:id", deductionController.getDeduction);
router.post("/", deductionController.createDeduction);
router.put("/:id", deductionController.updateDeduction);
router.delete("/:id", deductionController.deleteDeduction);

export default router;
