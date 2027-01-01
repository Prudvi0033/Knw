import { createHash } from "node:crypto";
import type { Context } from "hono";
import { DocumentModel } from "../models/document.model";
import {
  PDF_INSPECTION_CONFIG,
  PdfInspectionError,
  hasPdfMagicBytes,
  inspectPdf,
} from "../services/pdf-inspector.service";
import type { ProjectEnv } from "../types";

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function isUniqueViolation(err: unknown): boolean {
  if (!err || typeof err !== "object") return false;
  const candidate = err as { code?: string; cause?: { code?: string } };
  return candidate.code === "23505" || candidate.cause?.code === "23505";
}

function sanitizeFilename(name: string): string {
  const base = name.split(/[/\\]/).pop() ?? "document.pdf";
  return base.trim() || "document.pdf";
}

export async function listDocuments(c: Context<ProjectEnv>) {
  const project = c.get("project");
  const docs = await DocumentModel.listByProject(project.id);
  return c.json({ documents: docs });
}

export async function getDocument(c: Context<ProjectEnv>) {
  const project = c.get("project");
  const docId = c.req.param("docId");
  if (!docId || !UUID_REGEX.test(docId)) {
    return c.json({ error: "Document not found" }, 404);
  }

  const doc = await DocumentModel.findByIdInProject(project.id, docId);
  if (!doc) return c.json({ error: "Document not found" }, 404);
  return c.json({ document: doc });
}

export async function uploadDocument(c: Context<ProjectEnv>) {
  const project = c.get("project");

  let formData: FormData;
  try {
    formData = await c.req.formData();
  } catch {
    return c.json(
      { error: "Request must be multipart/form-data containing a PDF file.", code: "INVALID_FILE" },
      400,
    );
  }

  const file = formData.get("file");
  if (!(file instanceof File)) {
    return c.json(
      { error: "Please attach a PDF file in the 'file' field.", code: "INVALID_FILE" },
      400,
    );
  }

  const filename = sanitizeFilename(file.name);
  if (!filename.toLowerCase().endsWith(".pdf")) {
    return c.json(
      { error: "Only PDF files (.pdf) are supported.", code: "INVALID_FILE" },
      400,
    );
  }

  if (file.size === 0) {
    return c.json(
      { error: "The uploaded file is empty.", code: "INVALID_FILE" },
      400,
    );
  }

  if (file.size > PDF_INSPECTION_CONFIG.maxFileSizeBytes) {
    const limitMb = Math.round(PDF_INSPECTION_CONFIG.maxFileSizeBytes / (1024 * 1024));
    return c.json(
      { error: `File exceeds the ${limitMb} MB upload limit.`, code: "FILE_TOO_LARGE" },
      413,
    );
  }

  const bytes = new Uint8Array(await file.arrayBuffer());

  if (!hasPdfMagicBytes(bytes)) {
    return c.json(
      { error: "The uploaded file is not a valid PDF document.", code: "INVALID_FILE" },
      400,
    );
  }

  // SHA-256 of raw bytes for per-project deduplication before any heavy parsing.
  const contentHash = createHash("sha256").update(bytes).digest("hex");

  const existing = await DocumentModel.findByHashInProject(project.id, contentHash);
  if (existing) {
    return c.json(
      {
        error: `This file has already been uploaded to this project as "${existing.filename}".`,
        code: "DUPLICATE_DOCUMENT",
        existingDocument: {
          docId: existing.docId,
          filename: existing.filename,
          state: existing.state,
          createdAt: existing.createdAt,
        },
      },
      409,
    );
  }

  // Inspect in memory only (raw PDF bytes are intentionally not persisted).
  let inspection;
  try {
    inspection = await inspectPdf(bytes);
  } catch (err) {
    if (err instanceof PdfInspectionError) {
      return c.json(
        {
          error: err.message,
          code: err.code,
          ...(err.details ? { details: err.details } : {}),
        },
        err.status,
      );
    }
    console.error("Unexpected PDF inspection failure:", err);
    return c.json(
      { error: "Could not inspect the PDF file. Please try again.", code: "CORRUPT_PDF" },
      422,
    );
  }

  try {
    const document = await DocumentModel.createRegistered({
      projectId: project.id,
      filename,
      contentHash,
    });

    return c.json({ document, inspection }, 201);
  } catch (err) {
    if (isUniqueViolation(err)) {
      const concurrent = await DocumentModel.findByHashInProject(project.id, contentHash);
      return c.json(
        {
          error: concurrent
            ? `This file has already been uploaded to this project as "${concurrent.filename}".`
            : "This file has already been uploaded to this project.",
          code: "DUPLICATE_DOCUMENT",
          ...(concurrent
            ? {
                existingDocument: {
                  docId: concurrent.docId,
                  filename: concurrent.filename,
                  state: concurrent.state,
                  createdAt: concurrent.createdAt,
                },
              }
            : {}),
        },
        409,
      );
    }
    throw err;
  }
}

export async function updateDocumentNotes(c: Context<ProjectEnv>) {
  const project = c.get("project");
  const docId = c.req.param("docId");
  if (!docId || !UUID_REGEX.test(docId)) {
    return c.json({ error: "Document not found" }, 404);
  }

  const body = (await c.req.json().catch(() => null)) as { notes?: unknown } | null;
  if (!body || (typeof body.notes !== "string" && body.notes !== null)) {
    return c.json({ error: "notes must be a string or null" }, 400);
  }

  const trimmed = typeof body.notes === "string" ? body.notes.trim() || null : null;
  if (trimmed && trimmed.length > 5000) {
    return c.json({ error: "Notes cannot exceed 5,000 characters." }, 400);
  }

  const updated = await DocumentModel.updateNotes(project.id, docId, trimmed);
  if (!updated) return c.json({ error: "Document not found" }, 404);

  return c.json({ document: updated });
}

export async function deleteDocument(c: Context<ProjectEnv>) {
  const project = c.get("project");
  const docId = c.req.param("docId");
  if (!docId || !UUID_REGEX.test(docId)) {
    return c.json({ error: "Document not found" }, 404);
  }

  const deleted = await DocumentModel.deleteInProject(project.id, docId);
  if (!deleted) return c.json({ error: "Document not found" }, 404);

  return c.json({ deleted: true });
}
