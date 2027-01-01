import { and, desc, eq } from "drizzle-orm";
import { db } from "../db";
import { documents } from "../db/schema";

export type DocumentRow = typeof documents.$inferSelect;

export const DocumentModel = {
  listByProject(projectId: string) {
    return db
      .select()
      .from(documents)
      .where(eq(documents.projectId, projectId))
      .orderBy(desc(documents.createdAt));
  },

  async findByIdInProject(projectId: string, docId: string) {
    const [doc] = await db
      .select()
      .from(documents)
      .where(and(eq(documents.projectId, projectId), eq(documents.docId, docId)));
    return doc;
  },

  async findByHashInProject(projectId: string, contentHash: string) {
    const [doc] = await db
      .select()
      .from(documents)
      .where(and(eq(documents.projectId, projectId), eq(documents.contentHash, contentHash)));
    return doc;
  },

  async createRegistered(input: {
    projectId: string;
    filename: string;
    contentHash: string;
  }) {
    const [doc] = await db
      .insert(documents)
      .values({
        projectId: input.projectId,
        filename: input.filename,
        contentHash: input.contentHash,
        docVersion: 1,
        state: "REGISTERED",
      })
      .returning();
    return doc!;
  },

  async updateNotes(projectId: string, docId: string, notes: string | null) {
    const [doc] = await db
      .update(documents)
      .set({ notes })
      .where(and(eq(documents.projectId, projectId), eq(documents.docId, docId)))
      .returning();
    return doc;
  },

  async deleteInProject(projectId: string, docId: string) {
    const [deleted] = await db
      .delete(documents)
      .where(and(eq(documents.projectId, projectId), eq(documents.docId, docId)))
      .returning({ docId: documents.docId });
    return deleted;
  },
};
