import { prisma } from "../db/client.js";
import { getDataSourceMode } from "../config/dataSource.js";
import { OFFICIAL_PORTALS_REGISTRY, OfficialPortalRecord } from "../data/official_portals.js";

export const portalRepository = {
  async getOfficialPortals(): Promise<OfficialPortalRecord[]> {
    const mode = getDataSourceMode();
    if (mode === "postgres") {
      if (typeof prisma.officialPortal?.findMany !== "function") throw new Error("PostgreSQL repository is not initialized");
      try {
        const records = await prisma.officialPortal.findMany({
          orderBy: { id: "asc" },
        });
        return records.map((r, index) => ({
          id: `portal_${r.id}`,
          portalName: r.name,
          authority: r.category,
          url: r.url,
          verificationSource: "PostgreSQL Database",
          verificationStatus: r.verificationStatus as any,
          lastCheckedDate: new Date().toISOString().split("T")[0],
          serviceCategories: [r.category],
          notes: r.notes || undefined,
        }));
      } catch (error) {
        console.error("[PortalRepo] PostgreSQL official portal query failed");
        throw error;
      }
    }
    return OFFICIAL_PORTALS_REGISTRY;
  },
};
