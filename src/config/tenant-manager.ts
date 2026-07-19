import { catalogDbPool } from "./database";

// Re-export dbContext so middleware can import from here
export { dbContext } from "./db-context";

/**
 * Validates if a tenant exists in the catalog based on subdomain.
 * Returns the tenant ID (e.g. "FLINT") if found.
 */
export async function getTenantIdFromSubdomain(subdomain: string): Promise<string> {
  const [rows]: any = await catalogDbPool.query(
    "SELECT id FROM tenants WHERE subdomain = ? AND status = 'active'",
    [subdomain]
  );

  if (rows.length === 0) {
    throw new Error(`Tenant with subdomain '${subdomain}' not found or inactive`);
  }

  return rows[0].id;
}
