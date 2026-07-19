import { Router } from "express";
import * as otRecordController from "../controllers/ot_record.controller";

const router = Router();

router.get("/", otRecordController.getOTRecords);
router.get("/:id", otRecordController.getOTRecord);
router.post("/", otRecordController.createOTRecord);
router.put("/:id", otRecordController.updateOTRecord);
router.delete("/:id", otRecordController.deleteOTRecord);

export default router;
