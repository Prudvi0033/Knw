import { Hono } from "hono";
import { cors } from "hono/cors";
import { routes } from "./routes";
import { env } from "./config/env";

export const app = new Hono();

const allowedOrigins = new Set([
  env.clientOrigin.replace(/\/$/, ""),
  "http://localhost:3000",
  "http://127.0.0.1:3000",
]);

app.use(
  "*",
  cors({
    origin: (origin) => (allowedOrigins.has(origin) ? origin : env.clientOrigin),
    allowMethods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allowHeaders: ["Authorization", "Content-Type"],
  }),
);

app.route("/api/v1", routes);
