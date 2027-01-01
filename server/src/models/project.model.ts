import { and, count, desc, eq } from "drizzle-orm";
import { db } from "../db";
import { documents, projects } from "../db/schema";

export type Project = typeof projects.$inferSelect;

export const ProjectModel = {
  async create(userId: string, name: string, description?: string) {
    const [project] = await db.insert(projects).values({ userId, name, description }).returning();
    return { ...project!, documentCount: 0 };
  },

  async listByUser(userId: string) {
    const rows = await db
      .select({
        id: projects.id,
        userId: projects.userId,
        name: projects.name,
        description: projects.description,
        createdAt: projects.createdAt,
        updatedAt: projects.updatedAt,
        documentCount: count(documents.docId),
      })
      .from(projects)
      .leftJoin(documents, eq(documents.projectId, projects.id))
      .where(eq(projects.userId, userId))
      .groupBy(projects.id)
      .orderBy(desc(projects.createdAt));

    return rows.map((row) => ({
      ...row,
      documentCount: Number(row.documentCount ?? 0),
    }));
  },

  /** Returns undefined if the project is missing or belongs to someone else. */
  async findForUser(userId: string, projectId: string) {
    const [project] = await db
      .select()
      .from(projects)
      .where(and(eq(projects.id, projectId), eq(projects.userId, userId)));
    return project;
  },

  async deleteForUser(userId: string, projectId: string) {
    const [deleted] = await db
      .delete(projects)
      .where(and(eq(projects.id, projectId), eq(projects.userId, userId)))
      .returning({ id: projects.id });
    return deleted;
  },
};
