import { Request, Response } from "express";
import * as deductionService from "../services/deduction.service";



export async function getDeductions(req: Request, res: Response) {
  try {
    const { employee_id } = req.query;
    if (employee_id) {
      const deductions = await deductionService.getDeductionsByEmployee(employee_id as string);
      return res.json(deductions);
    }
    const deductions = await deductionService.getAllDeductions();

    res.json(deductions);
  } catch (error) {
    console.error("Error fetching deductions:", error);
    res.status(500).json({ error: "Internal Server Error" });
  }
}

export async function getDeduction(req: Request, res: Response) {
  try {
    const { id } = req.params;
    const deduction = await deductionService.getDeductionById(Number(id));
    if (!deduction) {
      return res.status(404).json({ error: "Deduction not found" });
    }
    res.json(deduction);
  } catch (error) {
    console.error("Error fetching deduction:", error);
    res.status(500).json({ error: "Internal Server Error" });
  }
}

export async function createDeduction(req: Request, res: Response) {
  try {
    const deduction = await deductionService.createDeduction(req.body);
    res.status(201).json(deduction);
  } catch (error: any) {
    console.error("Error creating deduction:", error);
    if (error.code === 'ER_DUP_ENTRY') {
      try {
        const empId = req.body.employee_id || req.body.employeeId;
        const monthKey = req.body.month_key || req.body.monthKey;
        if (empId && monthKey) {
          const existingRecords = (await deductionService.getDeductionsByEmployee(empId)) as any[];
          const existing = existingRecords.find(r => r.month_key === monthKey);
          if (existing && existing.id) {
            const updated = await deductionService.updateDeduction(existing.id, req.body);
            return res.status(200).json(updated);
          }
        }
      } catch (upsertError) {
        console.error("Upsert failed:", upsertError);
      }
      return res.status(400).json({ error: "Deduction for this employee and month already exists" });
    }
    res.status(500).json({ error: error instanceof Error ? error.message : String(error) });
  }
}

export async function updateDeduction(req: Request, res: Response) {
  try {
    const { id } = req.params;
    const deduction = await deductionService.updateDeduction(Number(id), req.body);
    res.json(deduction);
  } catch (error) {
    console.error("Error updating deduction:", error);
    res.status(500).json({ error: error instanceof Error ? error.message : String(error) });
  }
}

export async function deleteDeduction(req: Request, res: Response) {
  try {
    const { id } = req.params;
    await deductionService.deleteDeduction(Number(id));
    res.json({ message: "Deduction deleted successfully" });
  } catch (error) {
    console.error("Error deleting deduction:", error);
    res.status(500).json({ error: "Internal Server Error" });
  }
}

/** PATCH /deductions/waive/:employeeId/:monthKey */
export async function toggleWaiveLate(req: Request, res: Response) {
  try {
    const { employeeId, monthKey } = req.params;
    const { waive, late_minutes, late_deduction } = req.body;
    const result = await deductionService.toggleWaiveLate(
      employeeId as string, monthKey as string, !!waive,
      Number(late_minutes) || 0,
      Number(late_deduction) || 0
    );
    res.json(result);
  } catch (error) {
    console.error("Error toggling waive:", error);
    res.status(500).json({ error: "Internal Server Error" });
  }
}

/** POST /deductions/bulk-waive-late */
export async function bulkWaiveAllLate(req: Request, res: Response) {
  try {
    const { month_key } = req.body;
    if (!month_key) return res.status(400).json({ error: "month_key required" });
    const result = await deductionService.bulkWaiveAllLate(month_key);
    res.json(result);
  } catch (error) {
    console.error("Error bulk waiving:", error);
    res.status(500).json({ error: "Internal Server Error" });
  }
}
