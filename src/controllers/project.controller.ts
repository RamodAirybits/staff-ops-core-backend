import { Request, Response } from "express";
import * as projectService from "../services/project.service";

export async function getProjects(req: Request, res: Response) {
  try {
    const projects = await projectService.getAllProjects();
    res.json(projects);
  } catch (error) {
    console.error("Error fetching projects:", error);
    res.status(500).json({ error: "Internal Server Error" });
  }
}

export async function getProject(req: Request, res: Response) {
  try {
    const id = parseInt(req.params.id as string);
    const project = await projectService.getProjectById(id);
    if (!project) return res.status(404).json({ error: "Project not found" });
    res.json(project);
  } catch (error) {
    console.error("Error fetching project:", error);
    res.status(500).json({ error: "Internal Server Error" });
  }
}

export async function createProject(req: Request, res: Response) {
  try {
    const project = await projectService.createProject(req.body);
    res.status(201).json(project);
  } catch (error) {
    console.error("Error creating project:", error);
    res.status(500).json({ error: "Internal Server Error" });
  }
}

export async function updateProject(req: Request, res: Response) {
  try {
    const id = parseInt(req.params.id as string);
    const project = await projectService.updateProject(id, req.body);
    res.json(project);
  } catch (error) {
    console.error("Error updating project:", error);
    res.status(500).json({ error: "Internal Server Error" });
  }
}

export async function deleteProject(req: Request, res: Response) {
  try {
    const id = parseInt(req.params.id as string);
    await projectService.deleteProject(id);
    res.json({ message: "Project deleted successfully" });
  } catch (error) {
    console.error("Error deleting project:", error);
    res.status(500).json({ error: "Internal Server Error" });
  }
}
