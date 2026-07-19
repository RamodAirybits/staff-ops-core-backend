"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.deleteUser = exports.updateUser = exports.createUser = exports.listUsers = void 0;
const bcryptjs_1 = __importDefault(require("bcryptjs"));
const database_1 = require("../config/database");
function parseModuleAccess(value) {
    if (!value)
        return [];
    if (Array.isArray(value))
        return value.map(String);
    if (typeof value === "string") {
        try {
            const parsed = JSON.parse(value);
            return Array.isArray(parsed) ? parsed.map(String) : [];
        }
        catch {
            return [];
        }
    }
    return [];
}
const listUsers = async (_req, res) => {
    try {
        const [rows] = await database_1.dbPool.execute("SELECT id, username, role, employee_id, module_access, created_at FROM users ORDER BY id DESC");
        const users = (rows || []).map((u) => ({
            id: u.id,
            username: u.username,
            role: u.role,
            employee_id: u.employee_id,
            moduleAccess: parseModuleAccess(u.module_access),
            created_at: u.created_at,
        }));
        res.json(users);
    }
    catch (error) {
        console.error("listUsers error:", error);
        res.status(500).json({ error: "Internal server error" });
    }
};
exports.listUsers = listUsers;
const createUser = async (req, res) => {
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
        const passwordHash = await bcryptjs_1.default.hash(password, 10);
        const moduleAccessJson = JSON.stringify(parseModuleAccess(moduleAccess));
        await database_1.dbPool.execute("INSERT INTO users (username, password_hash, role, employee_id, module_access) VALUES (?, ?, ?, ?, ?)", [username, passwordHash, role, employee_id, moduleAccessJson]);
        res.json({ message: "User created" });
    }
    catch (error) {
        if (error?.code === "ER_DUP_ENTRY") {
            res.status(409).json({ error: "Username already exists" });
            return;
        }
        console.error("createUser error:", error);
        res.status(500).json({ error: "Internal server error" });
    }
};
exports.createUser = createUser;
const updateUser = async (req, res) => {
    const id = Number(req.params.id);
    const { password, role, employee_id, moduleAccess } = req.body || {};
    if (!id || Number.isNaN(id)) {
        res.status(400).json({ error: "Invalid user id" });
        return;
    }
    try {
        const updates = [];
        const params = [];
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
            const passwordHash = await bcryptjs_1.default.hash(password, 10);
            updates.push("password_hash = ?");
            params.push(passwordHash);
        }
        if (updates.length === 0) {
            res.status(400).json({ error: "No fields to update" });
            return;
        }
        params.push(id);
        await database_1.dbPool.execute(`UPDATE users SET ${updates.join(", ")} WHERE id = ?`, params);
        res.json({ message: "User updated" });
    }
    catch (error) {
        console.error("updateUser error:", error);
        res.status(500).json({ error: "Internal server error" });
    }
};
exports.updateUser = updateUser;
const deleteUser = async (req, res) => {
    const id = Number(req.params.id);
    if (!id || Number.isNaN(id)) {
        res.status(400).json({ error: "Invalid user id" });
        return;
    }
    try {
        // Protect default admin account
        const [rows] = await database_1.dbPool.execute("SELECT username FROM users WHERE id = ?", [id]);
        const username = rows?.[0]?.username;
        if (username === "admin") {
            res.status(400).json({ error: "Cannot delete default admin user" });
            return;
        }
        await database_1.dbPool.execute("DELETE FROM users WHERE id = ?", [id]);
        res.json({ message: "User deleted" });
    }
    catch (error) {
        console.error("deleteUser error:", error);
        res.status(500).json({ error: "Internal server error" });
    }
};
exports.deleteUser = deleteUser;
