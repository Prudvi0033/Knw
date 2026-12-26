import { createNeonAuth } from "@neon/auth/next/server";

// Neon Managed Auth (Better Auth) singleton for Next.js route handlers.
// Reads branch-level auth URL injected by `neon deploy` and the app-owned
// cookie secret (NEON_AUTH_COOKIE_SECRET) from .env.local.
export const auth = createNeonAuth({
  baseUrl: process.env.NEON_AUTH_BASE_URL!,
  cookies: {
    secret: process.env.NEON_AUTH_COOKIE_SECRET!,
  },
});
