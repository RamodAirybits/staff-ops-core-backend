import { Request, Response } from "express";
import * as variableAllowanceService from "../services/variable_allowance.service";

export async function getVariableAllowances(req: Request, res: Response) {
  try {
    const { employee_id } = req.query;
    if (employee_id) {
      const allowances = await variableAllowanceService.getVariableAllowancesByEmployee(employee_id as string);
      return res.json(allowances);
    }
    const allowances = await variableAllowanceService.getAllVariableAllowances();
    res.json(allowances);
  } catch (error) {
    console.error("Error fetching variable allowances:", error);
    res.status(500).json({ error: "Internal Server Error" });
  }
}

export async function getVariableAllowance(req: Request, res: Response) {
  try {
    const { id } = req.params;
    const allowance = await variableAllowanceService.getVariableAllowanceById(Number(id));
    if (!allowance) {
      return res.status(404).json({ error: "Variable allowance not found" });
    }
    res.json(allowance);
  } catch (error) {
    console.error("Error fetching variable allowance:", error);
    res.status(500).json({ error: "Internal Server Error" });
  }
}

export async function createVariableAllowance(req: Request, res: Response) {
  try {
    const allowance = await variableAllowanceService.createVariableAllowance(req.body);
    res.status(201).json(allowance);
  } catch (error: any) {
    console.error("Error creating variable allowance:", error);
    if (error.code === 'ER_DUP_ENTRY') {
      return res.status(400).json({ error: "Variable allowance for this employee and month already exists" });
    }
    res.status(500).json({ error: "Internal Server Error" });
  }
}

export async function updateVariableAllowance(req: Request, res: Response) {
  try {
    const { id } = req.params;
    const allowance = await variableAllowanceService.updateVariableAllowance(Number(id), req.body);
    res.json(allowance);
  } catch (error) {
    console.error("Error updating variable allowance:", error);
    res.status(500).json({ error: "Internal Server Error" });
  }
}

export async function deleteVariableAllowance(req: Request, res: Response) {
  try {
    const { id } = req.params;
    await variableAllowanceService.deleteVariableAllowance(Number(id));
    res.json({ message: "Variable allowance deleted successfully" });
  } catch (error) {
    console.error("Error deleting variable allowance:", error);
    res.status(500).json({ error: "Internal Server Error" });
  }
}
