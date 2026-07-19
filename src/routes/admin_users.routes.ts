import { Router } from "express";
import { authenticateJWT, requireRole } from "../middlewares/auth.middleware";
import * as adminUsersController from "../controllers/admin_users.controller";

const router = Router();

// Admin-only user management
router.get("/dashboard", authenticateJWT, requireRole(["admin"]), adminUsersController.getAdminDashboardStats);
router.get("/users", authenticateJWT, requireRole(["admin"]), adminUsersController.listUsers);
router.post("/users", authenticateJWT, requireRole(["admin"]), adminUsersController.createUser);
router.put("/users/:id", authenticateJWT, requireRole(["admin"]), adminUsersController.updateUser);
router.delete("/users/:id", authenticateJWT, requireRole(["admin"]), adminUsersController.deleteUser);
router.get("/backup", authenticateJWT, requireRole(["admin", "superadmin"]), adminUsersController.downloadDatabaseBackup);

export default router;

