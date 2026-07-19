import { TenantOnboardService } from "../src/services/tenant-onboard.service";
import { getTenantPool } from "../src/config/tenant-manager";
import { catalogDbPool, checkDatabaseConnection } from "../src/config/database";

async function runSimulation() {
  console.log("=== SaaS Multi-Tenant Architecture Simulation ===\n");
  
  // 1. Ensure master catalog schema is initialized
  await checkDatabaseConnection();
  console.log("Master catalog initialized.\n");

  try {
    // 2. Onboard Tenant A
    console.log("--- Onboarding Tenant A ---");
    const tenantA = await TenantOnboardService.provisionTenant({
      companyName: "Acme Corp",
      subdomain: "acme",
      planTier: "premium"
    });
    
    // 3. Onboard Tenant B
    console.log("\n--- Onboarding Tenant B ---");
    const tenantB = await TenantOnboardService.provisionTenant({
      companyName: "Stark Industries",
      subdomain: "stark",
      planTier: "enterprise"
    });

    console.log("\n=== Testing Data Isolation ===");
    
    // 4. Test Data Isolation
    const poolA = await getTenantPool("acme");
    const poolB = await getTenantPool("stark");

    // Insert an employee in Tenant A
    await poolA.query(
      `INSERT INTO employees (id, name, epf_no, type, category) VALUES (?, ?, ?, ?, ?)`,
      ["EMP001", "Tony Stark", "EPF-123", "Permanent", "office"]
    );
    console.log("Inserted 'Tony Stark' into Acme (Tenant A) database.");

    // Insert an employee in Tenant B
    await poolB.query(
      `INSERT INTO employees (id, name, epf_no, type, category) VALUES (?, ?, ?, ?, ?)`,
      ["EMP001", "Steve Rogers", "EPF-999", "Permanent", "office"]
    );
    console.log("Inserted 'Steve Rogers' into Stark Industries (Tenant B) database.");

    // Query both to prove isolation
    const [rowsA]: any = await poolA.query("SELECT * FROM employees");
    const [rowsB]: any = await poolB.query("SELECT * FROM employees");

    console.log("\n--- Isolation Results ---");
    console.log(`Acme (Tenant A) Employees count: ${rowsA.length} -> First employee: ${rowsA[0]?.name}`);
    console.log(`Stark (Tenant B) Employees count: ${rowsB.length} -> First employee: ${rowsB[0]?.name}`);

    if (rowsA[0].name === "Tony Stark" && rowsB[0].name === "Steve Rogers") {
      console.log("\n✅ ISOLATION VERIFIED: Databases are fully separated!");
    } else {
      console.error("\n❌ ISOLATION FAILED: Data leaked between tenants!");
    }

  } catch (err) {
    console.error("Simulation failed:", err);
  } finally {
    process.exit(0);
  }
}

runSimulation();
