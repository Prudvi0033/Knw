import { Context, Hono } from "hono";
import { projectRoutes } from "../routes/project.route";
import { db } from "../db";
import { sql } from "drizzle-orm";

export const routes = new Hono();


routes.get("/health", async (c) => {
    await db.execute(sql`SELECT 1`);

    return c.json({
        status: "ok",
        database: "connected",
    });
});

routes.route("/projects", projectRoutes);
