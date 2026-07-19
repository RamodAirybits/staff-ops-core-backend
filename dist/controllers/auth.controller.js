"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.getMe = exports.loginEmployee = exports.loginAdmin = void 0;
const bcryptjs_1 = __importDefault(require("bcryptjs"));
const jsonwebtoken_1 = __importDefault(require("jsonwebtoken"));
const database_1 = require("../config/database");
const env_1 = require("../config/env");
const loginAdmin = async (req, res) => {
    const { username, password } = req.body;
    try {
        const [rows] = await database_1.dbPool.execute("SELECT * FROM users WHERE username = ? AND role = 'admin'", [username]);
        if (rows.length === 0) {
            res.status(401).json({ error: "Invalid credentials or not an admin" });
            return;
        }
        const user = rows[0];
        const isMatch = await bcryptjs_1.default.compare(password, user.password_hash);
        if (!isMatch) {
            res.status(401).json({ error: "Invalid credentials" });
            return;
        }
        const token = jsonwebtoken_1.default.sign({
            id: user.id,
            username: user.username,
            role: user.role,
            employee_id: user.employee_id,
            moduleAccess: (() => {
                try {
                    return user.module_access ? JSON.parse(user.module_access) : [];
                }
                catch {
                    return [];
                }
            })(),
        }, env_1.env.jwtSecret, { expiresIn: "1d" });
        res.json({
            message: "Login successful",
            token,
            user: {
                id: user.id,
                username: user.username,
                role: user.role,
                moduleAccess: (() => {
                    try {
                        return user.module_access ? JSON.parse(user.module_access) : [];
                    }
                    catch {
                        return [];
                    }
                })(),
            },
        });
    }
    catch (error) {
        console.error("Login Admin error:", error);
        res.status(500).json({ error: "Internal server error" });
    }
};
exports.loginAdmin = loginAdmin;
const loginEmployee = async (req, res) => {
    const { username, password } = req.body; // Using username for employee_id or NIC if needed, let's assume it maps to username
    try {
        const [rows] = await database_1.dbPool.execute("SELECT * FROM users WHERE username = ? AND role = 'employee'", [username]);
        if (rows.length === 0) {
            res.status(401).json({ error: "Invalid credentials or not an employee" });
            return;
        }
        const user = rows[0];
        const isMatch = await bcryptjs_1.default.compare(password, user.password_hash);
        if (!isMatch) {
            res.status(401).json({ error: "Invalid credentials" });
            return;
        }
        const token = jsonwebtoken_1.default.sign({
            id: user.id,
            username: user.username,
            role: user.role,
            employee_id: user.employee_id,
            moduleAccess: (() => {
                try {
                    return user.module_access ? JSON.parse(user.module_access) : [];
                }
                catch {
                    return [];
                }
            })(),
        }, env_1.env.jwtSecret, { expiresIn: "1d" });
        res.json({
            message: "Login successful",
            token,
            user: {
                id: user.id,
                username: user.username,
                role: user.role,
                employee_id: user.employee_id,
                moduleAccess: (() => {
                    try {
                        return user.module_access ? JSON.parse(user.module_access) : [];
                    }
                    catch {
                        return [];
                    }
                })(),
            },
        });
    }
    catch (error) {
        console.error("Login Employee error:", error);
        res.status(500).json({ error: "Internal server error" });
    }
};
exports.loginEmployee = loginEmployee;
const getMe = async (req, res) => {
    if (!req.user) {
        res.status(401).json({ error: "Not authenticated" });
        return;
    }
    res.json({ user: req.user });
};
exports.getMe = getMe;
