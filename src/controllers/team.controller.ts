import { Request, Response } from "express";
import * as teamService from "../services/team.service";

export async function getTeams(req: Request, res: Response) {
  try {
    const teams = await teamService.getAllTeams();
    res.json(teams);
  } catch (error) {
    console.error("Error fetching teams:", error);
    res.status(500).json({ error: "Internal Server Error" });
  }
}

export async function getTeam(req: Request, res: Response) {
  try {
    const id = parseInt(req.params.id as string);
    const team = await teamService.getTeamById(id);
    if (!team) return res.status(404).json({ error: "Team not found" });
    res.json(team);
  } catch (error) {
    console.error("Error fetching team:", error);
    res.status(500).json({ error: "Internal Server Error" });
  }
}

export async function createTeam(req: Request, res: Response) {
  try {
    const team = await teamService.createTeam(req.body);
    res.status(201).json(team);
  } catch (error) {
    console.error("Error creating team:", error);
    res.status(500).json({ error: "Internal Server Error" });
  }
}

export async function updateTeam(req: Request, res: Response) {
  try {
    const id = parseInt(req.params.id as string);
    const team = await teamService.updateTeam(id, req.body);
    res.json(team);
  } catch (error) {
    console.error("Error updating team:", error);
    res.status(500).json({ error: "Internal Server Error" });
  }
}

export async function deleteTeam(req: Request, res: Response) {
  try {
    const id = parseInt(req.params.id as string);
    await teamService.deleteTeam(id);
    res.json({ message: "Team deleted successfully" });
  } catch (error) {
    console.error("Error deleting team:", error);
    res.status(500).json({ error: "Internal Server Error" });
  }
}

export async function addMember(req: Request, res: Response) {
  try {
    const id = parseInt(req.params.id as string);
    const { employeeId } = req.body;
    await teamService.addTeamMember(id, employeeId);
    res.json({ message: "Member added successfully" });
  } catch (error) {
    console.error("Error adding member:", error);
    res.status(500).json({ error: "Internal Server Error" });
  }
}

export async function removeMember(req: Request, res: Response) {
  try {
    const id = parseInt(req.params.id as string);
    const employeeId = req.params.employeeId as string;
    await teamService.removeTeamMember(id, employeeId);
    res.json({ message: "Member removed successfully" });
  } catch (error) {
    console.error("Error removing member:", error);
    res.status(500).json({ error: "Internal Server Error" });
  }
}
