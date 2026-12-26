import { auth } from "@/lib/auth/server";

// Next.js API route handler that proxies auth requests (sign-up, sign-in,
// session, sign-out, OAuth callbacks, etc.) to Neon Managed Auth.
export const { GET, POST, PUT, DELETE, PATCH } = auth.handler();
