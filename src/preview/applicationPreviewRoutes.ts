import { Router, Request, Response } from "express";
import {
  DOCUMENT_VERIFICATION_STATUS_META,
  PROCESSING_MODE_CATALOG,
  SYNTHETIC_APPLICATION_SERVICES,
  getSyntheticServiceBySlug,
} from "./applicationFixtures.js";
import {
  ADMIN_FORM_CATEGORIES,
  BUILDER_FIELD_PALETTE,
  SENSITIVITY_LABELS,
  SYNTHETIC_ADMIN_FORMS,
  UNCONFIGURED_SYNTHETIC_SERVICES,
  buildBlankAdminForm,
  getAdminFormBySlug,
  getUnconfiguredServiceBySlug,
} from "./adminFormFixtures.js";
import {
  ADMIN_PRICING_CATEGORIES,
  APPLICATION_STATUS_CATALOG,
  APPLICATION_STATUS_ORDER,
  SYNTHETIC_ADMIN_DOCUMENT_PACKAGES,
  SYNTHETIC_ADMIN_PRICING_RECORDS,
  SYNTHETIC_PRICE_SNAPSHOT_DEMOS,
} from "./pricingFixtures.js";

export function createApplicationPreviewRouter(): Router {
  const router = Router();

  router.get("/preview/apply/", (_req: Request, res: Response) => {
    res.setHeader("Cache-Control", "no-store, private");
    res.render("applications/preview_hub", {
      currentPath: "/preview/apply/",
      services: SYNTHETIC_APPLICATION_SERVICES,
      processingModes: PROCESSING_MODE_CATALOG,
    });
  });

  router.get("/preview/apply/:slug/", (req: Request, res: Response) => {
    res.setHeader("Cache-Control", "no-store, private");
    const slug = typeof req.params.slug === "string" ? req.params.slug : "";
    const service = getSyntheticServiceBySlug(slug);
    if (!service) {
      res.status(404).render("errors/404", {
        currentPath: req.path,
      });
      return;
    }

    const processingMeta = PROCESSING_MODE_CATALOG[service.processingMode];
    res.render("applications/apply", {
      currentPath: "/preview/apply/",
      service,
      processingMeta,
      allPreviewServices: SYNTHETIC_APPLICATION_SERVICES,
      documentVerificationMeta: DOCUMENT_VERIFICATION_STATUS_META,
    });
  });

  // Stage 16B — Administrator Dynamic Service Form Builder Dashboard (Preview Only)
  router.get("/preview/admin/forms/", (_req: Request, res: Response) => {
    res.setHeader("Cache-Control", "no-store, private");
    res.render("applications/admin_forms_dashboard", {
      currentPath: "/preview/admin/forms/",
      forms: SYNTHETIC_ADMIN_FORMS,
      unconfiguredServices: UNCONFIGURED_SYNTHETIC_SERVICES,
      categories: ADMIN_FORM_CATEGORIES,
      processingModes: PROCESSING_MODE_CATALOG,
      sensitivityLabels: SENSITIVITY_LABELS,
    });
  });

  // Stage 16B — New Form in Visual Builder (optionally pre-seeded from an unconfigured service)
  router.get("/preview/admin/forms/new/", (req: Request, res: Response) => {
    res.setHeader("Cache-Control", "no-store, private");
    const serviceSlug = typeof req.query.service === "string" ? req.query.service.trim() : "";
    const unconfigured = serviceSlug ? getUnconfiguredServiceBySlug(serviceSlug) : undefined;
    const formRecord = buildBlankAdminForm(unconfigured);
    res.render("applications/admin_form_builder", {
      currentPath: "/preview/admin/forms/",
      formRecord,
      isNewForm: true,
      palette: BUILDER_FIELD_PALETTE,
      processingModes: PROCESSING_MODE_CATALOG,
      sensitivityLabels: SENSITIVITY_LABELS,
      categories: ADMIN_FORM_CATEGORIES,
      allForms: SYNTHETIC_ADMIN_FORMS,
      stage16aSlug: null,
    });
  });

  // Stage 16B — Edit Existing Synthetic Form in Three-Panel Visual Builder
  router.get("/preview/admin/forms/:slug/", (req: Request, res: Response) => {
    res.setHeader("Cache-Control", "no-store, private");
    const slug = typeof req.params.slug === "string" ? req.params.slug : "";
    const formRecord = getAdminFormBySlug(slug);
    if (!formRecord) {
      res.status(404).render("errors/404", {
        currentPath: req.path,
      });
      return;
    }

    const stage16aMatch = getSyntheticServiceBySlug(formRecord.slug);
    res.render("applications/admin_form_builder", {
      currentPath: "/preview/admin/forms/",
      formRecord,
      isNewForm: false,
      palette: BUILDER_FIELD_PALETTE,
      processingModes: PROCESSING_MODE_CATALOG,
      sensitivityLabels: SENSITIVITY_LABELS,
      categories: ADMIN_FORM_CATEGORIES,
      allForms: SYNTHETIC_ADMIN_FORMS,
      stage16aSlug: stage16aMatch ? stage16aMatch.slug : null,
    });
  });

  // Stage 16C — Administrator Service Pricing, Price Snapshots & Status Preview (Preview Only)
  router.get("/preview/admin/pricing/", (_req: Request, res: Response) => {
    res.setHeader("Cache-Control", "no-store, private");
    res.render("applications/admin_pricing", {
      currentPath: "/preview/admin/pricing/",
      pricingRecords: SYNTHETIC_ADMIN_PRICING_RECORDS,
      snapshotDemos: SYNTHETIC_PRICE_SNAPSHOT_DEMOS,
      documentPackages: SYNTHETIC_ADMIN_DOCUMENT_PACKAGES,
      statusCatalog: APPLICATION_STATUS_CATALOG,
      statusOrder: APPLICATION_STATUS_ORDER,
      categories: ADMIN_PRICING_CATEGORIES,
    });
  });

  return router;
}

