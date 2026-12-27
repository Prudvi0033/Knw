import { app } from "./app";
import { env } from "./config/env";

console.log(`Server is listening on http://localhost:${env.port}`);

export default {
  port: env.port,
  fetch: app.fetch
}
