import { and, desc, eq } from "drizzle-orm";
import { db } from "../db";
import { projects } from "../db/schema";

export type Project = typeof projects.$inferSelect;

export const ProjectModel = {
  async create(userId: string, name: string, description?: string) {
    const [project] = await db.insert(projects).values({ userId, name, description }).returning();
    return project!;
  },

  listByUser(userId: string) {
    return db.select().from(projects).where(eq(projects.userId, userId)).orderBy(desc(projects.createdAt));
  },

  /** Returns undefined if the project is missing or belongs to someone else. */
  async findForUser(userId: string, projectId: string) {
    const [project] = await db
      .select()
      .from(projects)
      .where(and(eq(projects.id, projectId), eq(projects.userId, userId)));
    return project;
  },
};
