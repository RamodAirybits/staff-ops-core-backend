import { Request, Response } from "express";
import * as repaymentPlanService from "../services/repayment_plan.service";

export async function getRepaymentPlans(req: Request, res: Response) {
  try {
    const { employee_id } = req.query;
    if (employee_id) {
      const plans = await repaymentPlanService.getRepaymentPlansByEmployee(employee_id as string);
      return res.json(plans);
    }
    const plans = await repaymentPlanService.getAllRepaymentPlans();
    res.json(plans);
  } catch (error) {
    console.error("Error fetching repayment plans:", error);
    res.status(500).json({ error: "Internal Server Error" });
  }
}

export async function getRepaymentPlan(req: Request, res: Response) {
  try {
    const id = req.params.id as string;
    const plan = await repaymentPlanService.getRepaymentPlanById(id);
    if (!plan) {
      return res.status(404).json({ error: "Repayment plan not found" });
    }
    res.json(plan);
  } catch (error) {
    console.error("Error fetching repayment plan:", error);
    res.status(500).json({ error: "Internal Server Error" });
  }
}

export async function createRepaymentPlan(req: Request, res: Response) {
  try {
    const plan = await repaymentPlanService.createRepaymentPlan(req.body);
    res.status(201).json(plan);
  } catch (error: any) {
    console.error("Error creating repayment plan:", error);
    if (error.code === 'ER_DUP_ENTRY') {
      return res.status(400).json({ error: "Repayment plan with this ID already exists" });
    }
    res.status(500).json({ error: "Internal Server Error" });
  }
}

export async function updateRepaymentPlan(req: Request, res: Response) {
  try {
    const id = req.params.id as string;
    const plan = await repaymentPlanService.updateRepaymentPlan(id, req.body);
    res.json(plan);
  } catch (error) {
    console.error("Error updating repayment plan:", error);
    res.status(500).json({ error: "Internal Server Error" });
  }
}

export async function deleteRepaymentPlan(req: Request, res: Response) {
  try {
    const id = req.params.id as string;
    await repaymentPlanService.deleteRepaymentPlan(id);
    res.json({ message: "Repayment plan deleted successfully" });
  } catch (error) {
    console.error("Error deleting repayment plan:", error);
    res.status(500).json({ error: "Internal Server Error" });
  }
}
