import { Request, Response } from "express";
import bcrypt from "bcryptjs";
import { dbPool } from "../config/database";
import { spawn } from "child_process";
import { env } from "../config/env";
import zlib from "zlib";
function parseModuleAccess(value: any): string[] {
  if (!value) return [];
  if (Array.isArray(value)) return value.map(String);
  if (typeof value === "string") {
    try {
      const parsed = JSON.parse(value);
      return Array.isArray(parsed) ? parsed.map(String) : [];
    } catch {
      return [];
    }
  }
  return [];
}

export const listUsers = async (_req: Request, res: Response): Promise<void> => {
  try {
    const [rows]: any = await dbPool.execute(
      "SELECT id, username, role, employee_id, module_access, created_at FROM users ORDER BY id DESC"
    );

    const users = (rows || []).map((u: any) => ({
      id: u.id,
      username: u.username,
      role: u.role,
      employee_id: u.employee_id,
      moduleAccess: parseModuleAccess(u.module_access),
      created_at: u.created_at,
    }));

    res.json(users);
  } catch (error) {
    console.error("listUsers error:", error);
    res.status(500).json({ error: "Internal server error" });
  }
};

export const createUser = async (req: Request, res: Response): Promise<void> => {
  const { username, password, role = "employee", employee_id = null, moduleAccess = [] } = req.body || {};

  if (!username || typeof username !== "string") {
    res.status(400).json({ error: "username is required" });
    return;
  }
  if (!password || typeof password !== "string" || password.length < 4) {
    res.status(400).json({ error: "password is required (min 4 chars)" });
    return;
  }
  if (!role || typeof role !== "string") {
    res.status(400).json({ error: "role is required" });
    return;
  }

  try {
    const passwordHash = await bcrypt.hash(password, 10);
    const moduleAccessJson = JSON.stringify(parseModuleAccess(moduleAccess));

    await dbPool.execute(
      "INSERT INTO users (username, password_hash, role, employee_id, module_access) VALUES (?, ?, ?, ?, ?)",
      [username, passwordHash, role, employee_id, moduleAccessJson]
    );

    res.json({ message: "User created" });
  } catch (error: any) {
    if (error?.code === "ER_DUP_ENTRY") {
      res.status(409).json({ error: "Username already exists" });
      return;
    }
    console.error("createUser error:", error);
    res.status(500).json({ error: "Internal server error" });
  }
};

export const updateUser = async (req: Request, res: Response): Promise<void> => {
  const id = Number(req.params.id);
  const { password, role, employee_id, moduleAccess } = req.body || {};

  if (!id || Number.isNaN(id)) {
    res.status(400).json({ error: "Invalid user id" });
    return;
  }

  try {
    const updates: string[] = [];
    const params: any[] = [];

    if (typeof role === "string") {
      updates.push("role = ?");
      params.push(role);
    }
    if (employee_id !== undefined) {
      updates.push("employee_id = ?");
      params.push(employee_id || null);
    }
    if (moduleAccess !== undefined) {
      updates.push("module_access = ?");
      params.push(JSON.stringify(parseModuleAccess(moduleAccess)));
    }
    if (typeof password === "string" && password.length > 0) {
      const passwordHash = await bcrypt.hash(password, 10);
      updates.push("password_hash = ?");
      params.push(passwordHash);
    }

    if (updates.length === 0) {
      res.status(400).json({ error: "No fields to update" });
      return;
    }

    params.push(id);
    await dbPool.execute(`UPDATE users SET ${updates.join(", ")} WHERE id = ?`, params);

    res.json({ message: "User updated" });
  } catch (error) {
    console.error("updateUser error:", error);
    res.status(500).json({ error: "Internal server error" });
  }
};

export const deleteUser = async (req: Request, res: Response): Promise<void> => {
  const id = Number(req.params.id);
  if (!id || Number.isNaN(id)) {
    res.status(400).json({ error: "Invalid user id" });
    return;
  }

  try {
    // Protect default admin account
    const [rows]: any = await dbPool.execute("SELECT username FROM users WHERE id = ?", [id]);
    const username = rows?.[0]?.username;
    if (username === "admin") {
      res.status(400).json({ error: "Cannot delete default admin user" });
      return;
    }

    await dbPool.execute("DELETE FROM users WHERE id = ?", [id]);
    res.json({ message: "User deleted" });
  } catch (error) {
    console.error("deleteUser error:", error);
    res.status(500).json({ error: "Internal server error" });
  }
};

export const getAdminDashboardStats = async (req: Request, res: Response): Promise<void> => {
  try {
    // Basic super-admin stats (can be enriched later with tenant queries)
    const [
      [tenants],
      [employees]
    ] = await Promise.all([
      dbPool.execute("SELECT COUNT(*) as count FROM tenants"),
      dbPool.execute("SELECT COUNT(*) as count FROM employees")
    ]);
    
    // Recent audit logs / recent actions
    const recentAuditLogs = [
      {
        created_at: new Date().toISOString(),
        admin_user_id: "admin",
        action: "VIEW_DASHBOARD",
        target_type: "System",
        details: "Super Admin viewed dashboard"
      }
    ];

    res.json({
      stats: {
        totalTenants: (tenants as any[])[0]?.count || 0,
        totalMrr: 0, // Implement MRR logic based on plan_tier in tenants
        totalEmployees: (employees as any[])[0]?.count || 0,
        activeSessions: 1
      },
      recentAuditLogs
    });
  } catch (error) {
    console.error("getAdminDashboardStats error:", error);
    res.status(500).json({ error: "Internal server error" });
  }
};

export const downloadDatabaseBackup = async (req: Request, res: Response): Promise<void> => {
  try {
    const now = new Date();
    // Format: YYYY-MM-DD_HH-MM-SS
    const datePart = now.toISOString().split('T')[0];
    const timePart = now.toTimeString().split(' ')[0].replace(/:/g, '-');
    const filename = `backup_${datePart}_${timePart}.backup`;

    res.setHeader("Content-Type", "application/gzip");
    res.setHeader("Content-Disposition", `attachment; filename="${filename}"`);

    // Get list of databases to exclude heavy system schemas
    const [rows] = await dbPool.execute("SHOW DATABASES");
    const allDbs = (rows as any[]).map(row => row.Database);
    const excludeDbs = ['information_schema', 'mysql', 'performance_schema', 'sys'];
    const dbsToDump = allDbs.filter(db => !excludeDbs.includes(db));

    const dump = spawn("mysqldump", [
      "-h", env.db.host,
      "-P", env.db.port.toString(),
      "-u", env.db.user,
      `--password=${env.db.password}`,
      "--databases", ...dbsToDump
    ]);

    const gzip = zlib.createGzip();
    dump.stdout.pipe(gzip).pipe(res);

    dump.stderr.on("data", (data) => {
      console.error(`mysqldump stderr: ${data}`);
    });

    dump.on("error", (error) => {
      console.error("mysqldump process error:", error);
      if (!res.headersSent) {
        res.status(500).json({ error: "Failed to generate backup" });
      }
    });

    dump.on("close", (code) => {
      if (code !== 0) {
        console.error(`mysqldump process exited with code ${code}`);
        if (!res.headersSent) {
          res.status(500).end();
        }
      }
    });
  } catch (error) {
    console.error("Backup generation error:", error);
    if (!res.headersSent) {
      res.status(500).json({ error: "Internal server error" });
    }
  }
};
