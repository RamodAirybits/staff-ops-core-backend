import { Request, Response } from "express";
import * as repaymentInstallmentService from "../services/repayment_installment.service";

export async function getRepaymentInstallments(req: Request, res: Response) {
  try {
    const { plan_id } = req.query;
    if (plan_id) {
      const installments = await repaymentInstallmentService.getRepaymentInstallmentsByPlan(plan_id as string);
      return res.json(installments);
    }
    const installments = await repaymentInstallmentService.getAllRepaymentInstallments();
    res.json(installments);
  } catch (error) {
    console.error("Error fetching repayment installments:", error);
    res.status(500).json({ error: "Internal Server Error" });
  }
}

export async function getRepaymentInstallment(req: Request, res: Response) {
  try {
    const { id } = req.params;
    const installment = await repaymentInstallmentService.getRepaymentInstallmentById(Number(id));
    if (!installment) {
      return res.status(404).json({ error: "Repayment installment not found" });
    }
    res.json(installment);
  } catch (error) {
    console.error("Error fetching repayment installment:", error);
    res.status(500).json({ error: "Internal Server Error" });
  }
}

export async function createRepaymentInstallment(req: Request, res: Response) {
  try {
    const installment = await repaymentInstallmentService.createRepaymentInstallment(req.body);
    res.status(201).json(installment);
  } catch (error: any) {
    console.error("Error creating repayment installment:", error);
    if (error.code === 'ER_DUP_ENTRY') {
      return res.status(400).json({ error: "Repayment installment for this plan and month already exists" });
    }
    res.status(500).json({ error: "Internal Server Error" });
  }
}

export async function updateRepaymentInstallment(req: Request, res: Response) {
  try {
    const { id } = req.params;
    const installment = await repaymentInstallmentService.updateRepaymentInstallment(Number(id), req.body);
    res.json(installment);
  } catch (error) {
    console.error("Error updating repayment installment:", error);
    res.status(500).json({ error: "Internal Server Error" });
  }
}

export async function deleteRepaymentInstallment(req: Request, res: Response) {
  try {
    const { id } = req.params;
    await repaymentInstallmentService.deleteRepaymentInstallment(Number(id));
    res.json({ message: "Repayment installment deleted successfully" });
  } catch (error) {
    console.error("Error deleting repayment installment:", error);
    res.status(500).json({ error: "Internal Server Error" });
  }
}
