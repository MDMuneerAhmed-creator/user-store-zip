import dotenv from "dotenv";
dotenv.config();

export type DataSourceMode = "static" | "postgres";

export function validateDatabaseUrl(value = process.env.DATABASE_URL): string {
  if (!value?.trim()) throw new Error("[User Store Config] DATABASE_URL is required for PostgreSQL mode.");
  let parsed: URL;
  try { parsed = new URL(value); } catch { throw new Error("[User Store Config] DATABASE_URL must be a valid PostgreSQL URL."); }
  if (!["postgres:", "postgresql:"].includes(parsed.protocol) || !parsed.hostname || !parsed.pathname.slice(1)) {
    throw new Error("[User Store Config] DATABASE_URL must include a PostgreSQL scheme, host, and database name.");
  }
  return value;
}

export function getDataSourceMode(): DataSourceMode {
  const envSource = (process.env.DATA_SOURCE || "").trim().toLowerCase();
  const nodeEnv = (process.env.NODE_ENV || "").trim().toLowerCase();

  if (nodeEnv === "production" && envSource !== "postgres") {
    throw new Error("[User Store Config] Production requires DATA_SOURCE=postgres.");
  }
  if (envSource === "postgres") {
    validateDatabaseUrl();
    return "postgres";
  }
  if (envSource && envSource !== "static") throw new Error("[User Store Config] DATA_SOURCE must be 'static' or 'postgres'.");
  return "static";
}

export function validateDataSourceConfig(): void {
  const mode = getDataSourceMode();
  if (mode === "postgres") validateDatabaseUrl();
}
