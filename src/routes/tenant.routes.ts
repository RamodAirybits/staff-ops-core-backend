import { Router } from "express";
import { getTenants, provisionTenant, updateTenantPlan } from "../controllers/tenant.controller";

const router = Router();

// /api/tenants
router.get("/", getTenants);
router.post("/", provisionTenant);
router.patch("/:subdomain/plan", updateTenantPlan);
export default router;
