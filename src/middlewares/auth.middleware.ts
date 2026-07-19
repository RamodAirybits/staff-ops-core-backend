import { Request, Response, NextFunction } from "express";
import jwt from "jsonwebtoken";
import { env } from "../config/env";

export interface AuthRequest extends Request {
  user?: {
    id: number;
    username: string;
    role: string;
    employee_id: string | null;
    moduleAccess?: string[];
  };
}

export const authenticateJWT = (
  req: AuthRequest,
  res: Response,
  next: NextFunction
): void => {
  const authHeader = req.headers.authorization;

  if (authHeader) {
    const token = authHeader.split(" ")[1];

    jwt.verify(token, env.jwtSecret, (err, user) => {
      if (err) {
        return res.status(403).json({ error: "Forbidden - Invalid token" });
      }

      req.user = user as any;
      next();
    });
  } else {
    res.status(401).json({ error: "Unauthorized - No token provided" });
  }
};

export const requireRole =
  (roles: string[]) =>
  (req: AuthRequest, res: Response, next: NextFunction): void => {
    if (!req.user) {
      res.status(401).json({ error: "Unauthorized" });
      return;
    }
    if (!roles.includes(req.user.role)) {
      res.status(403).json({ error: "Forbidden" });
      return;
    }
    next();
  };

