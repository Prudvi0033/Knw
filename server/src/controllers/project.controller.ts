import type { Context } from "hono";
import { ProjectModel } from "../models/project.model";
import type { AuthEnv, ProjectEnv } from "../types";

export async function listProjects(c: Context<AuthEnv>) {
  return c.json({ projects: await ProjectModel.listByUser(c.get("userId")) });
}

export async function createProject(c: Context<AuthEnv>) {
  const body = (await c.req.json().catch(() => null)) as { name?: unknown; description?: unknown } | null;
  const name = typeof body?.name === "string" ? body.name.trim() : "";
  if (!name) return c.json({ error: "name is required" }, 400);

  const description = typeof body?.description === "string" ? body.description : undefined;
  const project = await ProjectModel.create(c.get("userId"), name, description);
  return c.json({ project }, 201);
}

export function getProject(c: Context<ProjectEnv>) {
  return c.json({ project: c.get("project") });
}

export async function deleteProject(c: Context<ProjectEnv>) {
  const project = c.get("project");
  await ProjectModel.deleteForUser(c.get("userId"), project.id);
  return c.json({ deleted: true });
}
