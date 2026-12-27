import {Hono} from "hono";
import {cors} from "hono/cors"
import { routes } from "./routes";
import { env } from "./config/env";

export const app = new Hono();

app.use("*", cors({origin: env.clientOrigin}));
app.route("/", routes)