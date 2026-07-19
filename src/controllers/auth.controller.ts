import { Request, Response } from "express";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { dbPool } from "../config/database";
import { env } from "../config/env";


export const loginAdmin = async (req: Request, res: Response): Promise<void> => {
  const { username, password } = req.body;

  try {
    const [rows]: any = await dbPool.execute("SELECT * FROM users WHERE username = ? AND role = 'admin'", [username]);

    if (rows.length === 0) {
      res.status(401).json({ error: "Invalid credentials or not an admin" });
      return;
    }

    const user = rows[0];
    const isMatch = await bcrypt.compare(password, user.password_hash);

    if (!isMatch) {
      res.status(401).json({ error: "Invalid credentials" });
      return;
    }

    const token = jwt.sign(
      {
        id: user.id,
        username: user.username,
        role: user.role,
        employee_id: user.employee_id,
        moduleAccess: (() => {
          try {
            return user.module_access ? JSON.parse(user.module_access) : [];
          } catch {
            return [];
          }
        })(),
      },
      env.jwtSecret,
      { expiresIn: "7d" }
    );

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
          } catch {
            return [];
          }
        })(),
      },
    });
  } catch (error) {
    console.error("Login Admin error:", error);
    res.status(500).json({ error: "Internal server error" });
  }
};

export const loginEmployee = async (req: Request, res: Response): Promise<void> => {
  const { username, password } = req.body; // Using username for employee_id or NIC if needed, let's assume it maps to username

  try {
    const [rows]: any = await dbPool.execute("SELECT * FROM users WHERE username = ? AND role = 'employee'", [username]);

    if (rows.length === 0) {
      res.status(401).json({ error: "Invalid credentials or not an employee" });
      return;
    }

    const user = rows[0];
    const isMatch = await bcrypt.compare(password, user.password_hash);

    if (!isMatch) {
      res.status(401).json({ error: "Invalid credentials" });
      return;
    }

    const token = jwt.sign(
      {
        id: user.id,
        username: user.username,
        role: user.role,
        employee_id: user.employee_id,
        moduleAccess: (() => {
          try {
            return user.module_access ? JSON.parse(user.module_access) : [];
          } catch {
            return [];
          }
        })(),
      },
      env.jwtSecret,
      { expiresIn: "7d" }
    );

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
          } catch {
            return [];
          }
        })(),
      },
    });
  } catch (error) {
    console.error("Login Employee error:", error);
    res.status(500).json({ error: "Internal server error" });
  }
};

export const getMe = async (req: any, res: Response): Promise<void> => {
  if (!req.user) {
    res.status(401).json({ error: "Not authenticated" });
    return;
  }
  res.json({ user: req.user });
};
