import { Router } from "express";
import { 
  uploadAttendance, 
  getAttendanceByDate, 
  getAttendanceMonthSummary, 
  getAttendanceByDateRange,
  updateAttendanceRecord,
  processFromDevice,
  createBlankAttendanceRecord,
  generateMissingRecords,
  clearJuneAttendance
} from "../controllers/attendance.controller";

const router = Router();

router.post("/upload", uploadAttendance);
router.get("/date/:date", getAttendanceByDate);
router.get("/range", getAttendanceByDateRange);
router.get("/month/:month", getAttendanceMonthSummary);
router.put("/record/:id", updateAttendanceRecord);
router.post("/process-device", processFromDevice);
router.post("/create-blank", createBlankAttendanceRecord);
router.post("/generate-missing", generateMissingRecords);
router.get("/clear-june", clearJuneAttendance);

export default router;
