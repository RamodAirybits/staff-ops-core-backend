import { dbPool } from "../config/database";

export interface Task {
  id: string;
  title: string;
  description: string;
  priority: string;
  type: string;
  status: string;
  epic?: string;
  project_id?: number;
  assignee_id?: string;
  due_date?: string;
  created_at?: string;
}

export async function getAllTasks() {
  const [rows] = await dbPool.query("SELECT * FROM tasks ORDER BY created_at DESC");
  return rows;
}

export async function getTaskById(id: string) {
  const [rows] = await dbPool.query("SELECT * FROM tasks WHERE id = ?", [id]);
  const tasks = rows as any[];
  return tasks.length > 0 ? tasks[0] : null;
}

export async function createTask(task: Partial<Task>) {
  const { id, title, description, priority, type, status, epic, project_id, assignee_id, due_date } = task;
  await dbPool.query(
    "INSERT INTO tasks (id, title, description, priority, type, status, epic, project_id, assignee_id, due_date) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
    [id, title, description, priority || 'medium', type || 'task', status || 'todo', epic || null, project_id || null, assignee_id || null, due_date || null]
  );
  return { ...task };
}

export async function updateTask(id: string, task: Partial<Task>) {
  const existingTask = await getTaskById(id);
  if (!existingTask) throw new Error("Task not found");

  const merged = { ...existingTask, ...task };

  await dbPool.query(
    "UPDATE tasks SET title = ?, description = ?, priority = ?, type = ?, status = ?, epic = ?, project_id = ?, assignee_id = ?, due_date = ? WHERE id = ?",
    [merged.title, merged.description, merged.priority, merged.type, merged.status, merged.epic, merged.project_id, merged.assignee_id, merged.due_date, id]
  );
  return { id, ...merged };
}

export async function deleteTask(id: string) {
  await dbPool.query("DELETE FROM tasks WHERE id = ?", [id]);
  return { id };
}
