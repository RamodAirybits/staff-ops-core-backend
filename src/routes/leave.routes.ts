import { Router } from "express";
import { allocateLeaves, applyLeave, getLeaveMonthSummary, getManualNoPay, addManualNoPay, removeManualNoPay, getAllLeaves, getAllocations, updateLeave, deleteLeave, updateAllocation, deleteAllocation } from "../controllers/leave.controller";

const router = Router();

router.get("/", getAllLeaves);
router.get("/allocations", getAllocations);
router.put("/allocations/:id", updateAllocation);
router.delete("/allocations/:id", deleteAllocation);
router.post("/allocate", allocateLeaves);
router.post("/apply", applyLeave);
router.put("/:id", updateLeave);
router.delete("/:id", deleteLeave);
router.get("/month/:month", getLeaveMonthSummary);
router.get("/nopay", getManualNoPay);
router.post("/nopay", addManualNoPay);
router.delete("/nopay/:id", removeManualNoPay);

export default router;
