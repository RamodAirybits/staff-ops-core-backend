import { Request, Response } from "express";
import * as employeeRequestService from "../services/employee_request.service";
import * as notificationService from "../services/notification.service";

export async function getEmployeeRequests(req: Request, res: Response) {
  try {
    const { employee_id } = req.query;
    if (employee_id) {
      const requests = await employeeRequestService.getEmployeeRequestsByEmployee(employee_id as string);
      return res.json(requests);
    }
    const requests = await employeeRequestService.getAllEmployeeRequests();
    res.json(requests);
  } catch (error) {
    console.error("Error fetching employee requests:", error);
    res.status(500).json({ error: "Internal Server Error" });
  }
}

export async function getEmployeeRequest(req: Request, res: Response) {
  try {
    const id = req.params.id as string;
    const request = await employeeRequestService.getEmployeeRequestById(id);
    if (!request) {
      return res.status(404).json({ error: "Employee request not found" });
    }
    res.json(request);
  } catch (error) {
    console.error("Error fetching employee request:", error);
    res.status(500).json({ error: "Internal Server Error" });
  }
}

export async function createEmployeeRequest(req: Request, res: Response) {
  try {
    const request = await employeeRequestService.createEmployeeRequest(req.body);
    res.status(201).json(request);
  } catch (error: any) {
    console.error("Error creating employee request:", error);
    if (error.code === 'ER_DUP_ENTRY') {
      return res.status(400).json({ error: "Employee request with this ID already exists" });
    }
    res.status(500).json({ error: "Internal Server Error" });
  }
}

export async function updateEmployeeRequest(req: Request, res: Response) {
  try {
    const id = req.params.id as string;
    const request = await employeeRequestService.updateEmployeeRequest(id, req.body);

    // Create notification when a request is sent for approval (status = Pending)
    if (req.body.status === "Pending") {
      try {
        // Fetch the full request with employee info
        const fullRequest = await employeeRequestService.getEmployeeRequestById(id);
        if (fullRequest) {
          const typeLabel =
            fullRequest.type === "salaryAdvance" ? "Salary Advance" :
            fullRequest.type === "festivalAdvance" ? "Festival Advance" :
            fullRequest.type === "loan" ? "Loan" : fullRequest.type;

          const amount = Number(fullRequest.amount).toLocaleString();

          await notificationService.createNotification({
            type: "approval_request",
            title: `New ${typeLabel} Request`,
            message: `Employee ${fullRequest.employee_id} has submitted a ${typeLabel.toLowerCase()} request for ₨${amount}. Please review and approve.`,
            reference_id: id,
            reference_type: fullRequest.type,
            target_role: "admin",
          });
        }
      } catch (notifError) {
        console.error("Failed to create notification:", notifError);
        // Don't fail the update because of notification issues
      }
    }

    res.json(request);
  } catch (error) {
    console.error("Error updating employee request:", error);
    res.status(500).json({ error: "Internal Server Error" });
  }
}

export async function deleteEmployeeRequest(req: Request, res: Response) {
  try {
    const id = req.params.id as string;
    await employeeRequestService.deleteEmployeeRequest(id);
    res.json({ message: "Employee request deleted successfully" });
  } catch (error) {
    console.error("Error deleting employee request:", error);
    res.status(500).json({ error: "Internal Server Error" });
  }
}
