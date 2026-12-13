import "dotenv/config";
import { defineConfig } from "@prisma/config";
import { validateDatabaseUrl } from "./src/config/dataSource.js";

export default defineConfig({
  earlyAccess: true,
  datasource: {
    url: validateDatabaseUrl(),
  },
});
