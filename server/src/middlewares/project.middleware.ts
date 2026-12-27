import { createMiddleware } from "hono/factory";
import { ProjectModel } from "../models/project.model";
import type { ProjectEnv } from "../types";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Loads :projectId and confirms the logged-in user owns it. Use after requireUser. */
export const requireProject = createMiddleware<ProjectEnv>(async (c, next) => {
  const projectId = c.req.param("projectId");
  const project =
    projectId && UUID.test(projectId)
      ? await ProjectModel.findForUser(c.get("userId"), projectId)
      : undefined;
  if (!project) return c.json({ error: "Project not found" }, 404);

  c.set("project", project);
  await next();
});
