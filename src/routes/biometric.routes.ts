import { Router } from "express";
import {
  getDevices,
  addDevice,
  deleteDevice,
  testConnection,
  syncLogs,
  getMappings,
  saveMapping,
  deleteMapping,
  getRawLogs,
} from "../controllers/biometric.controller";
import {
  getTemplates,
  deleteTemplate
} from "../controllers/template.controller";

const router = Router();

// Device routes
router.get("/devices", getDevices);
router.post("/devices", addDevice);
router.delete("/devices/:id", deleteDevice);
router.post("/devices/:id/test", testConnection);
router.post("/devices/:id/sync", syncLogs);

// Mapping routes
router.get("/mappings", getMappings);
router.post("/mappings", saveMapping);
router.delete("/mappings/:id", deleteMapping);

// Raw Logs
router.get("/logs", getRawLogs);

// Templates
router.get("/templates", getTemplates);
router.delete("/templates/:id", deleteTemplate);

export default router;
