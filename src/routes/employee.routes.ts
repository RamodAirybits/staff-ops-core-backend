import { Router } from "express";
import * as employeeController from "../controllers/employee.controller";

const router = Router();

router.get("/", employeeController.getEmployees);
router.get("/bulk-update-shifts", employeeController.bulkUpdateShifts);
router.get("/promotion-plans/list", employeeController.getPromotionPlans);
router.post("/promotion-plans/create", employeeController.createPromotionPlan);
router.put("/promotion-plans/:id", employeeController.updatePromotionPlan);
router.delete("/promotion-plans/:id", employeeController.deletePromotionPlan);
router.get("/:id", employeeController.getEmployee);
router.post("/", employeeController.createEmployee);
router.put("/:id", employeeController.updateEmployee);
router.delete("/:id", employeeController.deleteEmployee);

export default router;
