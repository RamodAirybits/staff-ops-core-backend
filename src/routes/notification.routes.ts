import { Router } from "express";
import * as ctrl from "../controllers/notification.controller";

const router = Router();

router.get("/", ctrl.getNotifications);
router.get("/unread-count", ctrl.getUnreadCount);
router.post("/", ctrl.createNotification);
router.put("/mark-all-read", ctrl.markAllAsRead);
router.put("/:id/read", ctrl.markAsRead);
router.delete("/:id", ctrl.deleteNotification);

export default router;
