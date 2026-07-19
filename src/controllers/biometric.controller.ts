import { Request, Response } from "express";
import { dbPool } from "../config/database";
import { syncLogsToDatabase, ZKtecoService } from "../services/zkteco.service";

export const getDevices = async (req: Request, res: Response): Promise<void> => {
  try {
    const [rows] = await dbPool.query("SELECT * FROM biometric_devices");
    res.json(rows);
  } catch (error) {
    res.status(500).json({ error: "Failed to fetch devices" });
  }
};

export const addDevice = async (req: Request, res: Response): Promise<void> => {
  const { name, ip_address, port = 4370 } = req.body;
  if (!name || !ip_address) {
    res.status(400).json({ error: "Name and IP address are required" });
    return;
  }
  
  try {
    const [result]: any = await dbPool.query(
      "INSERT INTO biometric_devices (name, ip_address, port, status) VALUES (?, ?, ?, 'disconnected')",
      [name, ip_address, port]
    );
    res.status(201).json({ id: result.insertId, name, ip_address, port, status: 'disconnected' });
  } catch (error) {
    res.status(500).json({ error: "Failed to add device" });
  }
};

export const deleteDevice = async (req: Request, res: Response): Promise<void> => {
  const { id } = req.params;
  try {
    await dbPool.query("DELETE FROM biometric_devices WHERE id = ?", [id]);
    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ error: "Failed to delete device" });
  }
};

export const testConnection = async (req: Request, res: Response): Promise<void> => {
  const { id } = req.params;
  try {
    const [rows]: any = await dbPool.query("SELECT * FROM biometric_devices WHERE id = ?", [id]);
    if (rows.length === 0) {
      res.status(404).json({ error: "Device not found" });
      return;
    }
    const device = rows[0];
    
    const service = new ZKtecoService(device.ip_address, device.port);
    const connected = await service.connect();
    
    if (connected) {
      const info = await service.getInfo();
      await service.disconnect();
      
      await dbPool.query("UPDATE biometric_devices SET status = 'connected' WHERE id = ?", [id]);
      res.json({ success: true, message: "Connected successfully", info });
    } else {
      await dbPool.query("UPDATE biometric_devices SET status = 'disconnected' WHERE id = ?", [id]);
      res.status(400).json({ success: false, message: "Connection failed" });
    }
  } catch (error) {
    res.status(500).json({ error: "Error testing connection" });
  }
};

export const syncLogs = async (req: Request, res: Response): Promise<void> => {
  const { id } = req.params;
  try {
    const [rows]: any = await dbPool.query("SELECT * FROM biometric_devices WHERE id = ?", [id]);
    if (rows.length === 0) {
      res.status(404).json({ error: "Device not found" });
      return;
    }
    const device = rows[0];
    
    const result = await syncLogsToDatabase(device.id, device.ip_address, device.port);
    res.json({ success: true, ...result });
  } catch (error: any) {
    res.status(500).json({ error: error.message || "Failed to sync logs" });
  }
};

export const getMappings = async (req: Request, res: Response): Promise<void> => {
  try {
    const [rows] = await dbPool.query(`
      SELECT b.*, e.name as employee_name 
      FROM biometric_users b 
      JOIN employees e ON b.employee_id = e.id
    `);
    res.json(rows);
  } catch (error) {
    res.status(500).json({ error: "Failed to fetch mappings" });
  }
};

export const saveMapping = async (req: Request, res: Response): Promise<void> => {
  const { employee_id, device_uid } = req.body;
  if (!employee_id || !device_uid) {
    res.status(400).json({ error: "Employee ID and Device UID required" });
    return;
  }
  
  try {
    await dbPool.query(
      "INSERT INTO biometric_users (employee_id, device_uid) VALUES (?, ?) ON DUPLICATE KEY UPDATE device_uid = ?",
      [employee_id, device_uid, device_uid]
    );
    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ error: "Failed to save mapping" });
  }
};

export const deleteMapping = async (req: Request, res: Response): Promise<void> => {
  const { id } = req.params;
  try {
    await dbPool.query("DELETE FROM biometric_users WHERE id = ?", [id]);
    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ error: "Failed to delete mapping" });
  }
};

export const getRawLogs = async (req: Request, res: Response): Promise<void> => {
  try {
    const [rows] = await dbPool.query(`
      SELECT c.*, e.name as employee_name 
      FROM checkinout c 
      JOIN employees e ON c.employee_id = e.id
      ORDER BY c.check_time DESC LIMIT 100
    `);
    res.json(rows);
  } catch (error) {
    res.status(500).json({ error: "Failed to fetch raw logs" });
  }
};
