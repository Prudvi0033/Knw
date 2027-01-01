import { Hono } from "hono";
import { createProject, deleteProject, getProject, listProjects } from "../controllers/project.controller";
import { requireUser } from "../middlewares/auth.middleware";
import { requireProject } from "../middlewares/project.middleware";
import { documentRoutes } from "./document.route";
import type { AuthEnv } from "../types";

export const projectRoutes = new Hono<AuthEnv>();

projectRoutes.use("*", requireUser);

projectRoutes.get("/", listProjects);
projectRoutes.post("/", createProject);

// Ownership check for one project and everything nested under it.
projectRoutes.use("/:projectId", requireProject);
projectRoutes.use("/:projectId/*", requireProject);
projectRoutes.get("/:projectId", getProject);
projectRoutes.delete("/:projectId", deleteProject);
projectRoutes.route("/:projectId/documents", documentRoutes);
