import { Router } from "express";
import { getHolidays, createHoliday, deleteHoliday } from "../controllers/holiday.controller";
import { authenticateJWT, requireRole } from "../middlewares/auth.middleware";

const router = Router();

router.get("/", authenticateJWT, getHolidays);
router.post("/", authenticateJWT, requireRole(["admin"]), createHoliday);
router.delete("/:id", authenticateJWT, requireRole(["admin"]), deleteHoliday);

export default router;
