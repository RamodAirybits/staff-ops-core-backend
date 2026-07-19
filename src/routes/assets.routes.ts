import { Router } from "express";
import * as assetsController from "../controllers/assets.controller";

const router = Router();

router.get("/", assetsController.getAssets);
router.get("/:id", assetsController.getAsset);
router.post("/", assetsController.createAsset);
router.put("/:id", assetsController.updateAsset);
router.delete("/:id", assetsController.deleteAsset);

export default router;
