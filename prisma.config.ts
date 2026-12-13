import { defineConfig } from "@prisma/config";

export default defineConfig({
  earlyAccess: true,
  datasource: {
    url: process.env.DATABASE_URL || "postgresql://user_store_user:user_store_password@localhost:5432/user_store_db?schema=public",
  },
});
