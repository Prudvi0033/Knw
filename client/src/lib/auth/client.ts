import { createAuthClient } from "@neon/auth/next";

// Browser auth client. It takes no arguments and proxies requests to the
// same-origin Next.js API route at /api/auth, which forwards to Neon Auth.
export const authClient = createAuthClient();
