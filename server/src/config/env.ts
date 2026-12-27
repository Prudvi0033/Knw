function required(name: string, value = process.env[name]): string {
  if (!value) throw new Error(`${name} is not set`);
  return value;
}

export const env = {
  port: Number(process.env.PORT ?? 4000),
  clientOrigin: process.env.CLIENT_ORIGIN ?? "http://localhost:3000",
  databaseUrl: required("DATABASE_URL"),
  authUrl: required("NEON_AUTH_URL", process.env.NEON_AUTH_BASE_URL ?? process.env.NEON_AUTH_BASE_URL)
    .replace(/\/$/, ""),
};
