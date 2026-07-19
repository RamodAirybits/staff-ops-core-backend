import { Request, Response } from "express";
import { catalogDbPool } from "../config/database";

export const getTenants = async (req: Request, res: Response) => {
  try {
    const [rows] = await catalogDbPool.query(
      "SELECT id, company_name, subdomain, status, plan_tier, max_users, created_at FROM tenants ORDER BY created_at DESC"
    );
    res.json(rows);
  } catch (error: any) {
    console.error("[TenantController] getTenants error:", error);
    res.status(500).json({ error: error.message || "Failed to fetch tenants" });
  }
};

export const provisionTenant = async (req: Request, res: Response) => {
  try {
    const { companyName, subdomain, planTier } = req.body;

    if (!companyName || !subdomain) {
      return res.status(400).json({ error: "Company Name and Subdomain are required" });
    }

    if (!/^[a-z0-9-]+$/.test(subdomain)) {
      return res.status(400).json({ error: "Subdomain can only contain lowercase letters, numbers, and hyphens" });
    }

    const [existing]: any = await catalogDbPool.query(
      "SELECT id FROM tenants WHERE subdomain = ?",
      [subdomain]
    );

    if (existing.length > 0) {
      return res.status(409).json({ error: "Subdomain is already in use" });
    }

    // Generate a clean tenant ID from subdomain
    const tenantId = subdomain.replace(/-/g, "_");
    const maxUsers = planTier === "enterprise" ? 999999 : planTier === "premium" ? 250 : 50;

    await catalogDbPool.query(
      `INSERT INTO tenants (id, company_name, subdomain, status, plan_tier, max_users)
       VALUES (?, ?, ?, 'active', ?, ?)`,
      [tenantId, companyName, subdomain, planTier || "basic", maxUsers]
    );

    res.status(201).json({
      id: tenantId,
      company_name: companyName,
      subdomain,
      status: "active",
      plan_tier: planTier || "basic",
      max_users: maxUsers,
    });
  } catch (error: any) {
    console.error("[TenantController] provisionTenant error:", error);
    res.status(500).json({ error: error.message || "Failed to provision tenant" });
  }
};
export const updateTenantPlan = async (req: Request, res: Response) => {
  try {
    const { subdomain } = req.params;
    const { plan } = req.body;
    if (!plan) {
      return res.status(400).json({ error: "Plan is required" });
    }
    await catalogDbPool.query(
      "UPDATE tenants SET plan_tier = ? WHERE subdomain = ?",
      [plan, subdomain]
    );
    res.json({ message: "Plan updated" });
  } catch (error: any) {
    console.error("[TenantController] updateTenantPlan error:", error);
    res.status(500).json({ error: error.message || "Failed to update tenant plan" });
  }
};
