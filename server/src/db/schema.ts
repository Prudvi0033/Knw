/**
 * Phase 1 schema. Ownership chain:
 *   neon_auth.user -> projects -> documents -> chunks
 */
import { sql } from "drizzle-orm";
import {
  check, foreignKey, index, integer, pgEnum, pgTable,
  text, timestamp, unique, uuid,
} from "drizzle-orm/pg-core";
import { authUser } from "./auth";

/** Where a document is in the pipeline. Phase 1 writes CHUNKED. */
export const documentState = pgEnum("document_state", [
  "REGISTERED", "CHUNKED", "EMBEDDED", "EXTRACTED", "RESOLVED", "PUBLISHED", "FAILED",
]);

/** Per-chunk progress of LLM extraction (Phase 2). */
export const extractionState = pgEnum("extraction_state", ["PENDING", "DONE", "FAILED"]);

const createdAt = () => timestamp("created_at", { withTimezone: true }).notNull().defaultNow();
const updatedAt = () =>
  timestamp("updated_at", { withTimezone: true }).notNull().defaultNow().$onUpdate(() => new Date());

/** PROJECTS: a user's workspace. Everything uploaded lives under one project. */
export const projects = pgTable(
  "projects",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id").notNull().references(() => authUser.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    description: text("description"),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [index("projects_user_id_idx").on(t.userId, t.createdAt)],
);

/** DOCUMENTS: one row per uploaded file, with its pipeline status. */
export const documents = pgTable(
  "documents",
  {
    docId: uuid("doc_id").primaryKey().defaultRandom(),
    projectId: uuid("project_id").notNull().references(() => projects.id, { onDelete: "cascade" }),
    filename: text("filename").notNull(),
    /** SHA-256 of the raw bytes, used to skip re-uploads. */
    contentHash: text("content_hash").notNull(),
    docVersion: integer("doc_version").notNull().default(1),
    state: documentState("state").notNull().default("REGISTERED"),
    chunkTotal: integer("chunk_total"),
    notes: text("notes"),
    failureStage: text("failure_stage"),
    failureReason: text("failure_reason"),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [
    // Dedupe is per project: two projects may hold the same file.
    unique("documents_project_hash_uq").on(t.projectId, t.contentHash),
    // Target of the composite foreign key on chunks.
    unique("documents_doc_project_uq").on(t.docId, t.projectId),
  ],
);

/** CHUNKS: the structure-aware pieces of a document. */
export const chunks = pgTable(
  "chunks",
  {
    /** Deterministic UUIDv5 computed in app code, so there is no default. */
    globalUuid: uuid("global_uuid").primaryKey(),
    docId: uuid("doc_id").notNull(),
    /** Copied from the document so project-scoped queries need no join. */
    projectId: uuid("project_id").notNull(),
    chunkSequence: integer("chunk_sequence").notNull(),
    sectionPath: text("section_path").notNull().default(""),
    sectionTitle: text("section_title").notNull().default(""),
    /** Full chunk text, including any overlap prefix. */
    text: text("text").notNull(),
    /** New (non-overlap) text is text.slice(start, end), in JavaScript string indexes. */
    ownedSpanStart: integer("owned_span_start").notNull(),
    ownedSpanEnd: integer("owned_span_end").notNull(),
    /** Source pages, for citations. */
    pageStart: integer("page_start"),
    pageEnd: integer("page_end"),
    tokenCount: integer("token_count"),
    extractionState: extractionState("extraction_state").notNull().default("PENDING"),
    /** Filled in Phase 3. */
    entityIds: uuid("entity_ids").array().notNull().default(sql`'{}'::uuid[]`),
    createdAt: createdAt(),
  },
  (t) => [
    // Guarantees a chunk's project always matches its document's project.
    foreignKey({
      name: "chunks_document_fk",
      columns: [t.docId, t.projectId],
      foreignColumns: [documents.docId, documents.projectId],
    }).onDelete("cascade"),
    unique("chunks_doc_sequence_uq").on(t.docId, t.chunkSequence),
    index("chunks_project_id_idx").on(t.projectId),
    check("chunks_owned_span_ck", sql`${t.ownedSpanStart} >= 0 AND ${t.ownedSpanEnd} >= ${t.ownedSpanStart}`),
  ],
);
