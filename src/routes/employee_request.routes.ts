import { Router } from "express";
import * as employeeRequestController from "../controllers/employee_request.controller";

const router = Router();

router.get("/", employeeRequestController.getEmployeeRequests);
router.get("/:id", employeeRequestController.getEmployeeRequest);
router.post("/", employeeRequestController.createEmployeeRequest);
router.put("/:id", employeeRequestController.updateEmployeeRequest);
router.delete("/:id", employeeRequestController.deleteEmployeeRequest);

export default router;
