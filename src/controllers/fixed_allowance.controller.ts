import { Request, Response } from "express";
import * as fixedAllowanceService from "../services/fixed_allowance.service";

export async function getFixedAllowances(_req: Request, res: Response) {
  try {
    const allowances = await fixedAllowanceService.getAllFixedAllowances();
    res.json(allowances);
  } catch (error) {
    console.error("Error fetching fixed allowances:", error);
    res.status(500).json({ error: "Internal Server Error" });
  }
}

export async function getFixedAllowance(req: Request, res: Response) {
  try {
    const employee_id = req.params.employee_id as string;
    const allowance = await fixedAllowanceService.getFixedAllowanceById(employee_id);
    if (!allowance) {
      return res.status(404).json({ error: "Fixed allowance not found" });
    }
    res.json(allowance);
  } catch (error) {
    console.error("Error fetching fixed allowance:", error);
    res.status(500).json({ error: "Internal Server Error" });
  }
}

export async function createFixedAllowance(req: Request, res: Response) {
  try {
    const allowance = await fixedAllowanceService.createFixedAllowance(req.body);
    res.status(201).json(allowance);
  } catch (error: any) {
    console.error("Error creating fixed allowance:", error);
    if (error.code === 'ER_DUP_ENTRY') {
      return res.status(400).json({ error: "Fixed allowance for this employee already exists" });
    }
    res.status(500).json({ error: "Internal Server Error" });
  }
}

export async function updateFixedAllowance(req: Request, res: Response) {
  try {
    const employee_id = req.params.employee_id as string;
    const allowance = await fixedAllowanceService.updateFixedAllowance(employee_id, req.body);
    res.json(allowance);
  } catch (error) {
    console.error("Error updating fixed allowance:", error);
    res.status(500).json({ error: "Internal Server Error" });
  }
}

export async function deleteFixedAllowance(req: Request, res: Response) {
  try {
    const employee_id = req.params.employee_id as string;
    await fixedAllowanceService.deleteFixedAllowance(employee_id);
    res.json({ message: "Fixed allowance deleted successfully" });
  } catch (error) {
    console.error("Error deleting fixed allowance:", error);
    res.status(500).json({ error: "Internal Server Error" });
  }
}
