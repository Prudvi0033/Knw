import type { Context } from "hono";
import { DocumentModel } from "../models/document.model";
import type { ProjectEnv } from "../types";

export async function listDocuments(c: Context<ProjectEnv>) {
  return c.json({ documents: await DocumentModel.listByProject(c.get("project").id) });
}
