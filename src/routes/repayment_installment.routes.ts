import { Router } from "express";
import * as repaymentInstallmentController from "../controllers/repayment_installment.controller";

const router = Router();

router.get("/", repaymentInstallmentController.getRepaymentInstallments);
router.get("/:id", repaymentInstallmentController.getRepaymentInstallment);
router.post("/", repaymentInstallmentController.createRepaymentInstallment);
router.put("/:id", repaymentInstallmentController.updateRepaymentInstallment);
router.delete("/:id", repaymentInstallmentController.deleteRepaymentInstallment);

export default router;
