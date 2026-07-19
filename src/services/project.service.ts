import { dbPool } from "../config/database";

export interface Project {
  id?: number;
  name: string;
  description: string;
  status: string;
  created_at?: string;
}

export async function getAllProjects() {
  const [rows] = await dbPool.query("SELECT * FROM projects ORDER BY id DESC");
  return rows;
}

export async function getProjectById(id: number) {
  const [rows] = await dbPool.query("SELECT * FROM projects WHERE id = ?", [id]);
  const projects = rows as any[];
  return projects.length > 0 ? projects[0] : null;
}

export async function createProject(project: Partial<Project>) {
  const { name, description, status } = project;
  const [result] = await dbPool.query(
    "INSERT INTO projects (name, description, status) VALUES (?, ?, ?)",
    [name, description, status || "active"]
  );
  return { id: (result as any).insertId, ...project };
}

export async function updateProject(id: number, project: Partial<Project>) {
  const { name, description, status } = project;
  await dbPool.query(
    "UPDATE projects SET name = ?, description = ?, status = ? WHERE id = ?",
    [name, description, status, id]
  );
  return { id, ...project };
}

export async function deleteProject(id: number) {
  await dbPool.query("DELETE FROM projects WHERE id = ?", [id]);
  return { id };
}
