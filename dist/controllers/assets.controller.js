"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
exports.getAssets = getAssets;
exports.getAsset = getAsset;
exports.createAsset = createAsset;
exports.updateAsset = updateAsset;
exports.deleteAsset = deleteAsset;
const assetsService = __importStar(require("../services/assets.service"));
async function getAssets(_req, res) {
    try {
        const assets = await assetsService.getAllAssets();
        res.json(assets);
    }
    catch (error) {
        console.error("Error fetching assets:", error);
        res.status(500).json({ error: "Internal Server Error" });
    }
}
async function getAsset(req, res) {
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
    }
    catch (error) {
        console.error("Error fetching asset:", error);
        res.status(500).json({ error: "Internal Server Error" });
    }
}
async function createAsset(req, res) {
    try {
        const { name, category } = req.body;
        if (!name || !category) {
            return res.status(400).json({ error: "Name and Category are required" });
        }
        const asset = await assetsService.createAsset(req.body);
        res.status(201).json(asset);
    }
    catch (error) {
        console.error("Error creating asset:", error);
        res.status(500).json({ error: "Internal Server Error" });
    }
}
async function updateAsset(req, res) {
    try {
        const id = Number(req.params.id);
        if (isNaN(id)) {
            return res.status(400).json({ error: "Invalid Asset ID" });
        }
        const asset = await assetsService.updateAsset(id, req.body);
        res.json(asset);
    }
    catch (error) {
        console.error("Error updating asset:", error);
        res.status(500).json({ error: "Internal Server Error" });
    }
}
async function deleteAsset(req, res) {
    try {
        const id = Number(req.params.id);
        if (isNaN(id)) {
            return res.status(400).json({ error: "Invalid Asset ID" });
        }
        await assetsService.deleteAsset(id);
        res.json({ message: "Asset deleted successfully" });
    }
    catch (error) {
        console.error("Error deleting asset:", error);
        res.status(500).json({ error: "Internal Server Error" });
    }
}
