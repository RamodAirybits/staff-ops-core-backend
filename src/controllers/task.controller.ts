import { Request, Response } from "express";
import * as taskService from "../services/task.service";
import * as employeeService from "../services/employee.service";
import * as projectService from "../services/project.service";
import { sendTaskAssignmentEmail } from "../utils/mailer";

export async function getTasks(req: Request, res: Response) {
  try {
    const tasks = await taskService.getAllTasks();
    res.json(tasks);
  } catch (error) {
    console.error("Error fetching tasks:", error);
    res.status(500).json({ error: "Internal Server Error" });
  }
}

export async function getTask(req: Request, res: Response) {
  try {
    const id = req.params.id as string;
    const task = await taskService.getTaskById(id);
    if (!task) return res.status(404).json({ error: "Task not found" });
    res.json(task);
  } catch (error) {
    console.error("Error fetching task:", error);
    res.status(500).json({ error: "Internal Server Error" });
  }
}

export async function createTask(req: Request, res: Response) {
  try {
    const task = await taskService.createTask(req.body);
    
    // Email integration
    if (task.assignee_id) {
      const employee = await employeeService.getEmployeeById(task.assignee_id);
      if (employee && employee.email) {
        let projectName = "No Project";
        if (task.project_id) {
           const project = await projectService.getProjectById(task.project_id);
           if (project) projectName = project.name;
        }
        await sendTaskAssignmentEmail(employee.email, task.title || "", projectName);
      }
    }

    res.status(201).json(task);
  } catch (error) {
    console.error("Error creating task:", error);
    res.status(500).json({ error: "Internal Server Error" });
  }
}

export async function updateTask(req: Request, res: Response) {
  try {
    const id = req.params.id as string;
    const oldTask = await taskService.getTaskById(id);
    const task = await taskService.updateTask(id, req.body);
    
    // Email integration if assignee changed
    if (req.body.assignee_id && (!oldTask || oldTask.assignee_id !== req.body.assignee_id)) {
       const employee = await employeeService.getEmployeeById(req.body.assignee_id);
       if (employee && employee.email) {
         let projectName = "No Project";
         if (req.body.project_id) {
            const project = await projectService.getProjectById(req.body.project_id);
            if (project) projectName = project.name;
         }
         await sendTaskAssignmentEmail(employee.email, req.body.title || oldTask?.title || "", projectName);
       }
    }

    res.json(task);
  } catch (error) {
    console.error("Error updating task:", error);
    res.status(500).json({ error: "Internal Server Error" });
  }
}

export async function deleteTask(req: Request, res: Response) {
  try {
    const id = req.params.id as string;
    await taskService.deleteTask(id);
    res.json({ message: "Task deleted successfully" });
  } catch (error) {
    console.error("Error deleting task:", error);
    res.status(500).json({ error: "Internal Server Error" });
  }
}
