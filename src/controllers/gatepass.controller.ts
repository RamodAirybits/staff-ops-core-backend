import { Request, Response } from "express";
import * as gatePassService from "../services/gatepass.service";

export async function getGatePasses(req: Request, res: Response) {
  try {
    const passes = await gatePassService.getAllGatePasses();
    res.json(passes);
  } catch (error) {
    console.error("Error fetching gate passes:", error);
    res.status(500).json({ error: "Internal Server Error" });
  }
}

export async function createGatePass(req: Request, res: Response) {
  try {
    const pass = await gatePassService.createGatePass(req.body);
    res.status(201).json(pass);
  } catch (error) {
    console.error("Error creating gate pass:", error);
    res.status(500).json({ error: "Internal Server Error" });
  }
}

export async function updateGatePass(req: Request, res: Response) {
  try {
    const id = parseInt(req.params.id as string, 10);
    const pass = await gatePassService.updateGatePass(id, req.body);
    res.json(pass);
  } catch (error) {
    console.error("Error updating gate pass:", error);
    res.status(500).json({ error: "Internal Server Error" });
  }
}

export async function deleteGatePass(req: Request, res: Response) {
  try {
    const id = parseInt(req.params.id as string, 10);
    await gatePassService.deleteGatePass(id);
    res.json({ message: "Gate pass deleted successfully" });
  } catch (error) {
    console.error("Error deleting gate pass:", error);
    res.status(500).json({ error: "Internal Server Error" });
  }
}
