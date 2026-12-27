/**
 * REFERENCE ONLY. Neon Auth (managed Better Auth) creates and owns neon_auth.user.
 * This file lets us point a foreign key at it. Do NOT export these from schema.ts
 * and do NOT add this file to drizzle.config.ts, or drizzle-kit will try to create it.
 */
import { pgSchema, text, uuid } from "drizzle-orm/pg-core";

const neonAuth = pgSchema("neon_auth");

export const authUser = neonAuth.table("user", {
  id: uuid("id").primaryKey(),
  name: text("name").notNull(),
  email: text("email").notNull(),
});
