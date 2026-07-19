import { Request, Response } from "express";
import * as salaryApprovalService from "../services/salary_approval.service";
import * as notificationService from "../services/notification.service";

export async function getSalaryApprovals(req: Request, res: Response) {
  try {
    const { employee_id } = req.query;
    if (employee_id) {
      const approvals = await salaryApprovalService.getSalaryApprovalsByEmployee(employee_id as string);
      return res.json(approvals);
    }
    const approvals = await salaryApprovalService.getAllSalaryApprovals();
    res.json(approvals);
  } catch (error) {
    console.error("Error fetching salary approvals:", error);
    res.status(500).json({ error: "Internal Server Error" });
  }
}

export async function getSalaryApproval(req: Request, res: Response) {
  try {
    const id = req.params.id as string;
    const approval = await salaryApprovalService.getSalaryApprovalById(id);
    if (!approval) {
      return res.status(404).json({ error: "Salary approval not found" });
    }
    res.json(approval);
  } catch (error) {
    console.error("Error fetching salary approval:", error);
    res.status(500).json({ error: "Internal Server Error" });
  }
}

export async function createSalaryApproval(req: Request, res: Response) {
  try {
    const approval = await salaryApprovalService.createSalaryApproval(req.body);

    // Create notification for salary approval
    try {
      const employeeName = req.body.employee_name || req.body.employee_id || 'Unknown';
      const nettSalary = Number(req.body.nett_salary || 0).toLocaleString();
      await notificationService.createNotification({
        type: "salary_approval",
        title: "New Salary Approval Request",
        message: `Salary approval for ${employeeName} (Nett: ₨${nettSalary}) requires your review.`,
        reference_id: approval.id || req.body.id,
        reference_type: "salaryApproval",
        target_role: "admin",
      });
    } catch (notifError) {
      console.error("Failed to create notification:", notifError);
    }

    res.status(201).json(approval);
  } catch (error: any) {
    console.error("Error creating salary approval:", error);
    res.status(500).json({ error: "Internal Server Error" });
  }
}

export async function updateSalaryApproval(req: Request, res: Response) {
  try {
    const id = req.params.id as string;
    const approval = await salaryApprovalService.updateSalaryApproval(id, req.body);
    res.json(approval);
  } catch (error) {
    console.error("Error updating salary approval:", error);
    res.status(500).json({ error: "Internal Server Error" });
  }
}

export async function deleteSalaryApproval(req: Request, res: Response) {
  try {
    const id = req.params.id as string;
    await salaryApprovalService.deleteSalaryApproval(id);
    res.json({ message: "Salary approval deleted successfully" });
  } catch (error) {
    console.error("Error deleting salary approval:", error);
    res.status(500).json({ error: "Internal Server Error" });
  }
}
