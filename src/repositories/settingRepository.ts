import { prisma } from "../db/client.js";
import { getDataSourceMode } from "../config/dataSource.js";
import { VERIFIED_CONTACT_INFO, VerifiedContactConfiguration } from "../data/contact.js";

export const settingRepository = {
  async getContactInfo(): Promise<VerifiedContactConfiguration> {
    const mode = getDataSourceMode();
    if (mode === "postgres") {
      if (typeof prisma.businessSetting?.findUnique !== "function") throw new Error("PostgreSQL repository is not initialized");
      try {
        const setting = await prisma.businessSetting.findUnique({
          where: { settingKey: "contact_info" },
        });
        if (setting && setting.settingValueJson) {
          const parsed = JSON.parse(setting.settingValueJson);
          return { ...VERIFIED_CONTACT_INFO, ...parsed };
        }
        throw new Error("Required contact settings are missing from PostgreSQL");
      } catch (error) {
        console.error("[SettingRepo] PostgreSQL business setting query failed");
        throw error;
      }
    }
    return VERIFIED_CONTACT_INFO;
  },
};
