import { Router } from "express";
import * as gatePassController from "../controllers/gatepass.controller";

const router = Router();

router.get("/", gatePassController.getGatePasses);
router.post("/", gatePassController.createGatePass);
router.put("/:id", gatePassController.updateGatePass);
router.delete("/:id", gatePassController.deleteGatePass);

export default router;
