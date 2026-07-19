import { Request, Response, NextFunction } from "express";
import { dbContext } from "../config/db-context";
import { catalogDbPool } from "../config/database";

/**
 * Express middleware that resolves the active tenant for every request.
 *
 * Resolution order:
 *   1. Subdomain: `clientb.hrsystem.com` → subdomain = "clientb"
 *   2. Header:    `x-tenant-id: clientb`
 *   3. Query:     `?tenant=clientb` (dev only)
 *   4. Default:   'flint' (backward compatibility for the main domain)
 *
 * The resolved tenant_id is stored in AsyncLocalStorage (dbContext).
 * The dbPool proxy then automatically injects:
 *   SET @current_tenant_id = '<tenantId>'
 * before every SQL query, enabling per-tenant row filtering via MySQL
 * Views or WHERE clauses that reference @current_tenant_id.
 */
export async function tenantResolverMiddleware(
  req: Request,
  res: Response,
  next: NextFunction
) {
  try {
    const hostname = req.hostname;
    let subdomainKey = "";

    // --- Resolve tenant identifier from request ---
    const isLocal =
      hostname === "localhost" ||
      hostname === "127.0.0.1" ||
      hostname.match(/^[0-9.]+$/);

    if (isLocal) {
      // Local dev: use header or query param, fall back to 'flint'
      subdomainKey =
        (req.headers["x-tenant-id"] as string) ||
        (req.query.tenant as string) ||
        "flint";
    } else {
      const parts = hostname.split(".");
      subdomainKey = parts.length >= 3 ? parts[0] : "flint";
    }

    // --- Validate tenant exists in catalog ---
    let tenantId = subdomainKey; // optimistic default

    try {
      const [rows]: any = await catalogDbPool.query(
        "SELECT id FROM tenants WHERE (subdomain = ? OR id = ?) AND status = 'active' LIMIT 1",
        [subdomainKey, subdomainKey]
      );

      if (rows.length > 0) {
        tenantId = rows[0].id;
      } else if (subdomainKey !== "flint") {
        // Unknown tenant on a non-local request: reject
        return res.status(403).json({
          error: `Unknown tenant: '${subdomainKey}'`,
        });
      }
    } catch (dbErr) {
      // If the tenants table doesn't exist yet (first boot), default to 'flint'
      tenantId = "flint";
    }

    // --- Scope the tenant_id to this request's async execution context ---
    dbContext.run(tenantId, () => {
      next();
    });
  } catch (error: any) {
    console.error("[TenantMiddleware] Error:", error.message);
    res.status(500).json({
      error: "Failed to resolve tenant context.",
    });
  }
}
