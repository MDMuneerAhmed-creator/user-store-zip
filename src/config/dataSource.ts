import dotenv from "dotenv";
dotenv.config();

export type DataSourceMode = "static" | "postgres";

export function getDataSourceMode(): DataSourceMode {
  const envSource = (process.env.DATA_SOURCE || "").trim().toLowerCase();
  const nodeEnv = (process.env.NODE_ENV || "").trim().toLowerCase();

  if (nodeEnv === "production" && !envSource) {
    return "postgres";
  }

  if (envSource === "postgres") {
    if (nodeEnv === "production" && !process.env.DATABASE_URL) {
      throw new Error("[User Store Config] Production mode with DATA_SOURCE=postgres requires DATABASE_URL to be defined.");
    }
    return "postgres";
  }

  return "static";
}

export function validateDataSourceConfig(): void {
  const mode = getDataSourceMode();
  if (mode === "postgres" && !process.env.DATABASE_URL) {
    throw new Error("[User Store Config] DATA_SOURCE is set to 'postgres', but DATABASE_URL environment variable is missing.");
  }
}
