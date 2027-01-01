import { createMiddleware } from "hono/factory";
import { createRemoteJWKSet, jwtVerify } from "jose";
import { env } from "../config/env";
import type { AuthEnv } from "../types";

const jwks = createRemoteJWKSet(new URL(`${env.authUrl}/.well-known/jwks.json`));
// Neon Auth issues JWTs with the auth host origin as both issuer and audience,
// even though the auth base URL itself includes the branch path.
const issuer = new URL(env.authUrl).origin;

/** Rejects requests without a valid Neon Auth token, and sets userId from it. */
export const requireUser = createMiddleware<AuthEnv>(async (c, next) => {
  const token = c.req.header("authorization")?.match(/^Bearer (.+)$/i)?.[1];
  if (!token) return c.json({ error: "Unauthorized" }, 401);

  let userId: string | undefined;
  try {
    userId = (await jwtVerify(token, jwks, { issuer })).payload.sub;
  } catch (err) {
    console.warn("JWT verification failed:", err instanceof Error ? err.message : err);
    return c.json({ error: "Unauthorized" }, 401);
  }
  if (!userId) return c.json({ error: "Unauthorized" }, 401);

  c.set("userId", userId);
  await next();
});
