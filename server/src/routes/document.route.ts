import { Hono } from "hono";
import {
  deleteDocument,
  getDocument,
  listDocuments,
  updateDocumentNotes,
  uploadDocument,
} from "../controllers/document.controller";
import type { ProjectEnv } from "../types";

export const documentRoutes = new Hono<ProjectEnv>();

documentRoutes.get("/", listDocuments);
documentRoutes.post("/", uploadDocument);
documentRoutes.get("/:docId", getDocument);
documentRoutes.patch("/:docId", updateDocumentNotes);
documentRoutes.delete("/:docId", deleteDocument);
