import { Request, Response } from "express";
import * as assetsService from "../services/assets.service";

export async function getAssets(_req: Request, res: Response) {
  try {
    const assets = await assetsService.getAllAssets();
    res.json(assets);
  } catch (error) {
    console.error("Error fetching assets:", error);
    res.status(500).json({ error: "Internal Server Error" });
  }
}

export async function getAsset(req: Request, res: Response) {
  try {
    const id = Number(req.params.id);
    if (isNaN(id)) {
      return res.status(400).json({ error: "Invalid Asset ID" });
    }
    const asset = await assetsService.getAssetById(id);
    if (!asset) {
      return res.status(404).json({ error: "Asset not found" });
    }
    res.json(asset);
  } catch (error) {
    console.error("Error fetching asset:", error);
    res.status(500).json({ error: "Internal Server Error" });
  }
}

export async function createAsset(req: Request, res: Response) {
  try {
    const { name, category } = req.body;
    if (!name || !category) {
      return res.status(400).json({ error: "Name and Category are required" });
    }
    const asset = await assetsService.createAsset(req.body);
    res.status(201).json(asset);
  } catch (error) {
    console.error("Error creating asset:", error);
    res.status(500).json({ error: "Internal Server Error" });
  }
}

export async function updateAsset(req: Request, res: Response) {
  try {
    const id = Number(req.params.id);
    if (isNaN(id)) {
      return res.status(400).json({ error: "Invalid Asset ID" });
    }
    const asset = await assetsService.updateAsset(id, req.body);
    res.json(asset);
  } catch (error) {
    console.error("Error updating asset:", error);
    res.status(500).json({ error: "Internal Server Error" });
  }
}

export async function deleteAsset(req: Request, res: Response) {
  try {
    const id = Number(req.params.id);
    if (isNaN(id)) {
      return res.status(400).json({ error: "Invalid Asset ID" });
    }
    await assetsService.deleteAsset(id);
    res.json({ message: "Asset deleted successfully" });
  } catch (error) {
    console.error("Error deleting asset:", error);
    res.status(500).json({ error: "Internal Server Error" });
  }
}
