import { dbPool } from "../config/database";

export interface Notification {
  id: number;
  type: string;
  title: string;
  message: string;
  reference_id: string | null;
  reference_type: string | null;
  target_role: string;
  is_read: boolean;
  created_at: string;
}

export async function getNotifications(targetRole?: string): Promise<Notification[]> {
  let query = "SELECT * FROM notifications";
  const params: any[] = [];

  if (targetRole) {
    query += " WHERE target_role = ? OR target_role = 'all'";
    params.push(targetRole);
  }

  query += " ORDER BY created_at DESC LIMIT 50";

  const [rows] = await dbPool.query(query, params);
  return (rows as any[]).map((r) => ({
    ...r,
    is_read: !!r.is_read,
  }));
}

export async function getUnreadCount(targetRole?: string): Promise<number> {
  let query = "SELECT COUNT(*) as count FROM notifications WHERE is_read = 0";
  const params: any[] = [];

  if (targetRole) {
    query += " AND (target_role = ? OR target_role = 'all')";
    params.push(targetRole);
  }

  const [rows] = await dbPool.query(query, params);
  return (rows as any[])[0].count;
}

export async function createNotification(data: {
  type: string;
  title: string;
  message: string;
  reference_id?: string;
  reference_type?: string;
  target_role?: string;
}): Promise<Notification> {
  const [result] = await dbPool.query(
    `INSERT INTO notifications (type, title, message, reference_id, reference_type, target_role)
     VALUES (?, ?, ?, ?, ?, ?)`,
    [
      data.type,
      data.title,
      data.message,
      data.reference_id || null,
      data.reference_type || null,
      data.target_role || "admin",
    ]
  );
  const insertId = (result as any).insertId;
  const [rows] = await dbPool.query("SELECT * FROM notifications WHERE id = ?", [insertId]);
  const row = (rows as any[])[0];
  return { ...row, is_read: !!row.is_read };
}

export async function markAsRead(id: number): Promise<boolean> {
  const [result] = await dbPool.query("UPDATE notifications SET is_read = 1 WHERE id = ?", [id]);
  return (result as any).affectedRows > 0;
}

export async function markAllAsRead(targetRole?: string): Promise<void> {
  let query = "UPDATE notifications SET is_read = 1 WHERE is_read = 0";
  const params: any[] = [];

  if (targetRole) {
    query += " AND (target_role = ? OR target_role = 'all')";
    params.push(targetRole);
  }

  await dbPool.query(query, params);
}

export async function deleteNotification(id: number): Promise<boolean> {
  const [result] = await dbPool.query("DELETE FROM notifications WHERE id = ?", [id]);
  return (result as any).affectedRows > 0;
}
