import mysql from "mysql2/promise";
import { v4 as uuidv4 } from "uuid";
import { catalogDbPool } from "../config/database";
// Bypass TS rootDir check by using a dynamic require
const scriptPath = "../../scripts/migrate";
const { runMigrations } = require(scriptPath);
import { env } from "../config/env";

export interface OnboardTenantDTO {
  companyName: string;
  subdomain: string;
  planTier?: string;
}

export class TenantOnboardService {
  /**
   * Provisions a brand new tenant.
   * 1. Creates a new database for the tenant.
   * 2. Runs all migrations to build the schema.
   * 3. Registers the tenant in the catalog DB.
   */
  static async provisionTenant(data: OnboardTenantDTO) {
    const tenantId = uuidv4();
    const dbName = `tenant_${data.subdomain.replace(/[^a-zA-Z0-9]/g, "_")}_${Date.now()}`;
    const dbPassword = env.db.password; // In prod, generate a secure random password and dedicated DB user per tenant
    const dbUser = env.db.user;
    
    console.log(`[TenantOnboard] Provisioning tenant: ${data.subdomain} (DB: ${dbName})`);

    // 1. Create the database
    // We use the catalog pool to run the CREATE DATABASE command
    await catalogDbPool.query(`CREATE DATABASE IF NOT EXISTS \`${dbName}\``);

    // 2. Connect directly to the new database and run migrations
    const tenantConnection = await mysql.createConnection({
      host: env.db.host,
      port: env.db.port,
      user: dbUser,
      password: dbPassword,
      database: dbName,
    });

    try {
      console.log(`[TenantOnboard] Running schema migrations for ${dbName}...`);
      await runMigrations(tenantConnection);
      console.log(`[TenantOnboard] Schema provisioning complete for ${dbName}`);
    } catch (error) {
      console.error(`[TenantOnboard] Schema migration failed for ${dbName}`, error);
      // Clean up the partially created database
      await catalogDbPool.query(`DROP DATABASE IF EXISTS \`${dbName}\``);
      throw error;
    } finally {
      await tenantConnection.end();
    }

    // 3. Register the tenant in the central catalog
    await catalogDbPool.query(
      `INSERT INTO tenants (
        id, company_name, subdomain, db_host, db_port, db_name, db_user, db_password, status, plan_tier
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        tenantId,
        data.companyName,
        data.subdomain,
        env.db.host,
        env.db.port,
        dbName,
        dbUser,
        dbPassword,
        'active',
        data.planTier || 'basic',
      ]
    );

    console.log(`[TenantOnboard] Successfully provisioned tenant ${data.companyName}`);

    return {
      tenantId,
      companyName: data.companyName,
      subdomain: data.subdomain,
      status: 'active',
      database: dbName,
    };
  }
}
