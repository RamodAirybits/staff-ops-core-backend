import { dbPool } from "../config/database";
import { Employee } from "./employee.service";

export interface Team {
  id?: number;
  name: string;
  description: string;
  created_at?: string;
  members?: Employee[];
}

export async function getAllTeams() {
  const [rows] = await dbPool.query("SELECT * FROM teams ORDER BY id DESC");
  return rows;
}

export async function getTeamById(id: number) {
  const [teamRows] = await dbPool.query("SELECT * FROM teams WHERE id = ?", [id]);
  const teams = teamRows as any[];
  if (teams.length === 0) return null;
  
  const team = teams[0];
  const [memberRows] = await dbPool.query(
    "SELECT e.* FROM employees e JOIN team_members tm ON e.id = tm.employee_id WHERE tm.team_id = ?",
    [id]
  );
  team.members = memberRows;
  return team;
}

export async function createTeam(team: Partial<Team>) {
  const { name, description } = team;
  const [result] = await dbPool.query(
    "INSERT INTO teams (name, description) VALUES (?, ?)",
    [name, description]
  );
  return { id: (result as any).insertId, ...team };
}

export async function updateTeam(id: number, team: Partial<Team>) {
  const { name, description } = team;
  await dbPool.query(
    "UPDATE teams SET name = ?, description = ? WHERE id = ?",
    [name, description, id]
  );
  return { id, ...team };
}

export async function deleteTeam(id: number) {
  await dbPool.query("DELETE FROM teams WHERE id = ?", [id]);
  return { id };
}

export async function addTeamMember(teamId: number, employeeId: string) {
  await dbPool.query("INSERT IGNORE INTO team_members (team_id, employee_id) VALUES (?, ?)", [teamId, employeeId]);
  return { teamId, employeeId };
}

export async function removeTeamMember(teamId: number, employeeId: string) {
  await dbPool.query("DELETE FROM team_members WHERE team_id = ? AND employee_id = ?", [teamId, employeeId]);
  return { teamId, employeeId };
}
