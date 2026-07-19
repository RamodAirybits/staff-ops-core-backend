import { Request, Response, NextFunction } from 'express';
import { dbContext } from '../config/db-context';
import { catalogDbPool } from '../config/database';

/** Middleware to ensure the requester is a super‑admin */
export function requireSuperAdmin(req: Request, res: Response, next: NextFunction) {
  // Assuming the user object is attached by auth.middleware after JWT verification
  const user = (req as any).user;
  if (!user) {
    return res.status(401).json({ error: 'Unauthenticated' });
  }
  if (user.role !== 'superadmin') {
    return res.status(403).json({ error: 'Forbidden – super‑admin only' });
  }
  next();
}

/** Middleware that checks if an impersonation session is active */
export async function impersonationMiddleware(req: Request, res: Response, next: NextFunction) {
  const user = (req as any).user;
  if (!user) return next();

  // If the request already carries an impersonatedUserId claim, honor it.
  const impersonatedId = (req as any).impersonatedUserId;
  if (impersonatedId) {
    // Replace the user object with the impersonated user's details (minimal)
    (req as any).user = { ...user, id: impersonatedId, impersonated: true };
    return next();
  }

  // Otherwise, check if there is an active impersonation record for this admin
  try {
    const [rows]: any = await catalogDbPool.query(
      `SELECT * FROM impersonations WHERE admin_user_id = ? AND status = 'active' AND expires_at > NOW() LIMIT 1`,
      [user.id]
    );
    if (rows.length > 0) {
      const imp = rows[0];
      (req as any).user = { ...user, id: imp.target_user_id, impersonated: true };
    }
  } catch (err) {
    console.error('[ImpersonationMiddleware] error:', err);
  }
  next();
}
