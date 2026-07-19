import { Router } from "express";
import { loginAdmin, loginEmployee, getMe } from "../controllers/auth.controller";
import { authenticateJWT } from "../middlewares/auth.middleware";

const router = Router();

router.post("/login/admin", loginAdmin);
router.post("/login/employee", loginEmployee);
router.get("/me", authenticateJWT, getMe);

export default router;
