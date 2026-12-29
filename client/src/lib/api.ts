export interface HealthResponse {
  status: string;
  message?: string;
}

export interface Project {
  id: string;
  userId: string;
  name: string;
  description: string | null;
  createdAt: string;
  updatedAt: string;
}

export class ApiError extends Error {
  status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = "ApiError";
    this.status = status;
  }
}

const API_URL =
  process.env.NEXT_PUBLIC_API_URL?.replace(/\/$/, "") ?? "http://localhost:4000";

let cachedToken: { token: string; expiresAt: number } | null = null;

function getTokenExpiry(token: string): number {
  try {
    const segment = token.split(".")[1];
    if (!segment) return 0;
    const base64 = segment.replace(/-/g, "+").replace(/_/g, "/");
    const padded = base64.padEnd(Math.ceil(base64.length / 4) * 4, "=");
    const payload = JSON.parse(atob(padded)) as { exp?: unknown };
    return typeof payload.exp === "number" ? payload.exp * 1000 : 0;
  } catch {
    return 0;
  }
}

export function clearAuthTokenCache() {
  cachedToken = null;
}

async function fetchAuthToken(): Promise<string | null> {
  // Ask the auth proxy for a fresh JWT. Calling getSession() instead can hit
  // the signed session_data cookie cache, which does not include the JWT.
  const res = await fetch("/api/auth/token", {
    method: "GET",
    credentials: "same-origin",
    cache: "no-store",
    headers: { Accept: "application/json" },
  });

  if (res.status === 401 || res.status === 403) return null;
  if (!res.ok) {
    throw new ApiError("Could not verify your session. Please try again.", res.status);
  }

  const data = (await res.json().catch(() => null)) as { token?: unknown } | null;
  if (typeof data?.token !== "string" || !data.token) return null;

  const expiresAt = getTokenExpiry(data.token);
  cachedToken = {
    token: data.token,
    expiresAt: expiresAt > 0 ? expiresAt - 10_000 : Date.now() + 60_000,
  };
  return data.token;
}

async function getAuthToken(forceRefresh = false): Promise<string | null> {
  if (!forceRefresh && cachedToken && cachedToken.expiresAt > Date.now()) {
    return cachedToken.token;
  }
  cachedToken = null;
  return fetchAuthToken();
}

export async function apiFetch<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${API_URL}${path}`, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      ...init?.headers,
    },
    cache: "no-store",
  });

  const text = await res.text();
  let payload: unknown = null;
  if (text) {
    try {
      payload = JSON.parse(text);
    } catch {
      payload = null;
    }
  }

  if (!res.ok) {
    const message =
      typeof payload === "object" &&
      payload !== null &&
      "error" in payload &&
      typeof (payload as { error?: unknown }).error === "string"
        ? (payload as { error: string }).error
        : `API request failed: ${res.status} ${res.statusText}`;
    throw new ApiError(message, res.status);
  }

  return payload as T;
}

export async function authApiFetch<T>(path: string, init?: RequestInit): Promise<T> {
  const request = (token: string) =>
    apiFetch<T>(path, {
      ...init,
      headers: {
        ...(init?.headers as Record<string, string> | undefined),
        Authorization: `Bearer ${token}`,
      },
    });

  const token = await getAuthToken();
  if (!token) {
    throw new ApiError("Your session has expired. Please sign in again.", 401);
  }

  try {
    return await request(token);
  } catch (err) {
    if (err instanceof ApiError && err.status === 401) {
      // The cached JWT may have expired between refreshes. Get a new one from
      // the still-valid Neon Auth session and retry once.
      const refreshedToken = await getAuthToken(true);
      if (refreshedToken) {
        try {
          return await request(refreshedToken);
        } catch (retryErr) {
          if (retryErr instanceof ApiError && retryErr.status === 401) {
            clearAuthTokenCache();
          }
          throw retryErr;
        }
      }
      clearAuthTokenCache();
    }
    throw err;
  }
}

export function getHealth(): Promise<HealthResponse> {
  return apiFetch<HealthResponse>("/health");
}

export async function listProjects(): Promise<Project[]> {
  const data = await authApiFetch<{ projects: Project[] }>("/projects");
  return data.projects ?? [];
}

export async function createProject(input: {
  name: string;
  description?: string;
}): Promise<Project> {
  const data = await authApiFetch<{ project: Project }>("/projects", {
    method: "POST",
    body: JSON.stringify(input),
  });
  return data.project;
}
