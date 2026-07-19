import { Router } from "express";
import * as teamController from "../controllers/team.controller";

const router = Router();

router.get("/", teamController.getTeams);
router.get("/:id", teamController.getTeam);
router.post("/", teamController.createTeam);
router.put("/:id", teamController.updateTeam);
router.delete("/:id", teamController.deleteTeam);

router.post("/:id/members", teamController.addMember);
router.delete("/:id/members/:employeeId", teamController.removeMember);

export default router;
