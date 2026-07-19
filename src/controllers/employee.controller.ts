import { Request, Response } from "express";
import * as employeeService from "../services/employee.service";
import { dbPool } from "../config/database";

export async function getEmployees(req: Request, res: Response) {
  try {
    const employees = await employeeService.getAllEmployees();
    res.json(employees);
  } catch (error) {
    console.error("Error fetching employees:", error);
    res.status(500).json({ error: "Internal Server Error" });
  }
}

export async function getEmployee(req: Request, res: Response) {
  try {
    const id = req.params.id as string;
    const employee = await employeeService.getEmployeeById(id);
    if (!employee) {
      return res.status(404).json({ error: "Employee not found" });
    }
    res.json(employee);
  } catch (error) {
    console.error("Error fetching employee:", error);
    res.status(500).json({ error: "Internal Server Error" });
  }
}

export async function createEmployee(req: Request, res: Response) {
  try {
    const employee = await employeeService.createEmployee(req.body);
    res.status(201).json(employee);
  } catch (error: any) {
    console.error("Error creating employee:", error);
    if (error.code === 'ER_DUP_ENTRY') {
      return res.status(400).json({ error: "Employee with this NIC already exists" });
    }
    res.status(500).json({ error: "Internal Server Error" });
  }
}

export async function updateEmployee(req: Request, res: Response) {
  try {
    const id = req.params.id as string;
    const employee = await employeeService.updateEmployee(id, req.body);
    res.json(employee);
  } catch (error) {
    console.error("Error updating employee:", error);
    res.status(500).json({ error: "Internal Server Error" });
  }
}

export async function deleteEmployee(req: Request, res: Response) {
  try {
    const id = req.params.id as string;
    await employeeService.deleteEmployee(id);
    res.json({ message: "Employee deleted successfully" });
  } catch (error) {
    console.error("Error deleting employee:", error);
    res.status(500).json({ error: "Internal Server Error" });
  }
}

export async function getPromotionPlans(_req: Request, res: Response) {
  try {
    const plans = await employeeService.getPromotionPlans();
    res.json(plans);
  } catch (error) {
    console.error("Error fetching promotion plans:", error);
    res.status(500).json({ error: "Internal Server Error" });
  }
}

export async function createPromotionPlan(req: Request, res: Response) {
  try {
    const plan = await employeeService.createPromotionPlan(req.body);
    res.status(201).json(plan);
  } catch (error) {
    console.error("Error creating promotion plan:", error);
    res.status(500).json({ error: "Internal Server Error" });
  }
}

export async function updatePromotionPlan(req: Request, res: Response) {
  try {
    const id = parseInt(req.params.id as string, 10);
    const plan = await employeeService.updatePromotionPlan(id, req.body);
    res.json(plan);
  } catch (error) {
    console.error("Error updating promotion plan:", error);
    res.status(500).json({ error: "Internal Server Error" });
  }
}

export async function deletePromotionPlan(req: Request, res: Response) {
  try {
    const id = parseInt(req.params.id as string, 10);
    await employeeService.deletePromotionPlan(id);
    res.json({ message: "Promotion plan deleted successfully" });
  } catch (error) {
    console.error("Error deleting promotion plan:", error);
    res.status(500).json({ error: "Internal Server Error" });
  }
}

export async function bulkUpdateShifts(req: Request, res: Response) {
  try {
    const [
      [normalShifts],
      [satShifts]
    ]: any = await Promise.all([
      dbPool.query("SELECT id, name FROM shifts WHERE LOWER(name) LIKE '%normal%'"),
      dbPool.query("SELECT id, name FROM shifts WHERE LOWER(name) LIKE '%saturday%'")
    ]);
    
    if (normalShifts.length === 0 || satShifts.length === 0) {
      return res.status(400).json({ error: "Could not find 'normal' or 'saturday' shifts in the database." });
    }

    const [result]: any = await dbPool.query(`
      UPDATE employees 
      SET shift_id = ?, saturday_shift_id = ?, sunday_shift_id = NULL
    `, [normalShifts[0].id, satShifts[0].id]);

    res.json({ message: `Successfully updated ${result.affectedRows} employees! Normal Shift: ${normalShifts[0].name}, Saturday Shift: ${satShifts[0].name}` });
  } catch (error) {
    console.error("Error bulk updating shifts:", error);
    res.status(500).json({ error: "Internal Server Error" });
  }
}
