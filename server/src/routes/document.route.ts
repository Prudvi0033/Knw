import { Hono } from "hono";
import { listDocuments } from "../controllers/document.controller";
import type { ProjectEnv } from "../types";

// Mounted under /projects/:projectId/documents, after auth and ownership checks.
export const documentRoutes = new Hono<ProjectEnv>().get("/", listDocuments);
