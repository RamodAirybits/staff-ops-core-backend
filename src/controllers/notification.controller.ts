import { Request, Response } from "express";
import * as notificationService from "../services/notification.service";

export async function getNotifications(req: Request, res: Response) {
  try {
    const targetRole = (req.query.role as string) || "admin";
    const notifications = await notificationService.getNotifications(targetRole);
    res.json(notifications);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
}

export async function getUnreadCount(req: Request, res: Response) {
  try {
    const targetRole = (req.query.role as string) || "admin";
    const count = await notificationService.getUnreadCount(targetRole);
    res.json({ count });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
}

export async function createNotification(req: Request, res: Response) {
  try {
    const notification = await notificationService.createNotification(req.body);
    res.status(201).json(notification);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
}

export async function markAsRead(req: Request, res: Response) {
  try {
    const id = parseInt(req.params.id as string, 10);
    const success = await notificationService.markAsRead(id);
    if (!success) return res.status(404).json({ error: "Notification not found" });
    res.json({ success: true });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
}

export async function markAllAsRead(req: Request, res: Response) {
  try {
    const targetRole = (req.query.role as string) || "admin";
    await notificationService.markAllAsRead(targetRole);
    res.json({ success: true });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
}

export async function deleteNotification(req: Request, res: Response) {
  try {
    const id = parseInt(req.params.id as string, 10);
    const success = await notificationService.deleteNotification(id);
    if (!success) return res.status(404).json({ error: "Notification not found" });
    res.json({ success: true });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
}
