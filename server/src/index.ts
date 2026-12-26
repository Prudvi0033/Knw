import { Hono } from "hono";
import { cors } from "hono/cors";

const PORT = Number(process.env.PORT ?? 4000);
const CLIENT_ORIGIN = process.env.CLIENT_ORIGIN ?? "http://localhost:3000";

const app = new Hono();

app.use(
  "*",
  cors({
    origin: CLIENT_ORIGIN,
  })
);

app.get("/health", (c) => {
  return c.json({ status: "ok", message: "Testing" });
});

console.log(`Server listening on http://localhost:${PORT}`);

export default {
  port: PORT,
  fetch: app.fetch,
};
