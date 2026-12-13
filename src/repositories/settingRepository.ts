import { prisma } from "../db/client.js";
import { getDataSourceMode } from "../config/dataSource.js";
import { VERIFIED_CONTACT_INFO, VerifiedContactConfiguration } from "../data/contact.js";

export const settingRepository = {
  async getContactInfo(): Promise<VerifiedContactConfiguration> {
    const mode = getDataSourceMode();
    if (mode === "postgres" && prisma && typeof prisma.businessSetting?.findUnique === "function") {
      try {
        const setting = await prisma.businessSetting.findUnique({
          where: { settingKey: "contact_info" },
        });
        if (setting && setting.settingValueJson) {
          const parsed = JSON.parse(setting.settingValueJson);
          return { ...VERIFIED_CONTACT_INFO, ...parsed };
        }
      } catch (error) {
        console.error("[SettingRepo] Error fetching business settings from PostgreSQL:", error);
      }
    }
    return VERIFIED_CONTACT_INFO;
  },
};
