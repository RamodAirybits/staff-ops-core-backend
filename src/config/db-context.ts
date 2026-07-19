import { AsyncLocalStorage } from "async_hooks";

/**
 * Request-scoped context storage for the active tenant's ID.
 * When the tenant middleware resolves a tenant, it calls dbContext.run(tenantId, next),
 * allowing any downstream code to easily retrieve the active tenant_id.
 */
export const dbContext = new AsyncLocalStorage<string>();
