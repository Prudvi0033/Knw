import { Hono } from "hono";
import { cors } from "hono/cors";
import { sql } from "drizzle-orm";
import { db } from "./db";
import { documents } from "./db/schema";

const PORT = Number(process.env.PORT ?? 4000);
const CLIENT_ORIGIN = process.env.CLIENT_ORIGIN ?? "http://localhost:3000";

const app = new Hono();

app.use(
  "*",
  cors({
    origin: CLIENT_ORIGIN,
  })
);

app.get("/health", async (c) => {
  await db.execute(sql`SELECT 1`);
  return c.json({ status: "ok", database: "connected" });
});

app.get("/documents", async (c) => {
  const rows = await db.select().from(documents);
  return c.json({ documents: rows });
});

console.log(`Server listening on http://localhost:${PORT}`);

export default {
  port: PORT,
  fetch: app.fetch,
};
