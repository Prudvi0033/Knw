import { desc, eq } from "drizzle-orm";
import { db } from "../db";
import { documents } from "../db/schema";

export const DocumentModel = {
  listByProject(projectId: string) {
    return db.select().from(documents).where(eq(documents.projectId, projectId)).orderBy(desc(documents.createdAt));
  },
};
