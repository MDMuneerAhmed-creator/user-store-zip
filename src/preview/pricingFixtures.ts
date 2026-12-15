export type ApplicationLifecycleStatus =
  | "DRAFT"
  | "PAYMENT_PENDING"
  | "PAYMENT_VERIFIED"
  | "UNDER_REVIEW"
  | "PROCESSING"
  | "ADDITIONAL_DETAILS_REQUIRED"
  | "APPLIED"
  | "AWAITING_APPROVAL"
  | "APPROVED"
  | "COMPLETED"
  | "REJECTED"
  | "REFUNDED";

export interface ApplicationStatusMeta {
  code: ApplicationLifecycleStatus;
  label: string;
  tone: "neutral" | "warning" | "info" | "progress" | "applied" | "success" | "danger" | "refund";
  stageGroup: "Pre-Submission" | "Verification & Desk" | "Official Portal" | "Outcome";
  customerSummary: string;
  adminNote: string;
}

export const APPLICATION_STATUS_CATALOG: Readonly<
  Record<ApplicationLifecycleStatus, ApplicationStatusMeta>
> = Object.freeze({
  DRAFT: {
    code: "DRAFT",
    label: "Draft",
    tone: "neutral",
    stageGroup: "Pre-Submission",
    customerSummary: "Application details are being prepared and have not been submitted for payment.",
    adminNote: "Saved draft before checkout; pricing uses current published service tariff.",
  },
  PAYMENT_PENDING: {
    code: "PAYMENT_PENDING",
    label: "Payment Pending",
    tone: "warning",
    stageGroup: "Pre-Submission",
    customerSummary: "Review completed; awaiting checkout confirmation and payment verification.",
    adminNote: "Quotation snapshot created with expiry window; recalculate if quote expires.",
  },
  PAYMENT_VERIFIED: {
    code: "PAYMENT_VERIFIED",
    label: "Payment Verified",
    tone: "info",
    stageGroup: "Verification & Desk",
    customerSummary: "Payment has been verified and the application is queued for User Store desk review.",
    adminNote: "Server-verified Razorpay signature & captured quote snapshot locked.",
  },
  UNDER_REVIEW: {
    code: "UNDER_REVIEW",
    label: "Under Review",
    tone: "info",
    stageGroup: "Verification & Desk",
    customerSummary: "User Store operator is checking form accuracy and attached documents.",
    adminNote: "Pre-filing quality check active.",
  },
  PROCESSING: {
    code: "PROCESSING",
    label: "Processing",
    tone: "progress",
    stageGroup: "Verification & Desk",
    customerSummary: "Application package is actively being prepared for portal filing or studio production.",
    adminNote: "Assigned to operator queue.",
  },
  ADDITIONAL_DETAILS_REQUIRED: {
    code: "ADDITIONAL_DETAILS_REQUIRED",
    label: "Additional Details Required",
    tone: "warning",
    stageGroup: "Verification & Desk",
    customerSummary: "Action needed: clearer document scan or clarification requested before filing.",
    adminNote: "Customer notified to update missing field or replacement document.",
  },
  APPLIED: {
    code: "APPLIED",
    label: "Applied",
    tone: "applied",
    stageGroup: "Official Portal",
    customerSummary: "Submitted to the official portal or authority desk; awaiting authority review and decision.",
    adminNote: "Distinct from Completed: filing has been lodged externally, but final certificate/card is not yet issued.",
  },
  AWAITING_APPROVAL: {
    code: "AWAITING_APPROVAL",
    label: "Awaiting Approval",
    tone: "progress",
    stageGroup: "Official Portal",
    customerSummary: "Authority verification is in progress and final official sign-off is pending.",
    adminNote: "Tracked against external acknowledgement reference.",
  },
  APPROVED: {
    code: "APPROVED",
    label: "Approved",
    tone: "info",
    stageGroup: "Outcome",
    customerSummary: "Approved by the issuing authority; final document or dispatch preparation is underway.",
    adminNote: "Ready for print, lamination, or customer download handover.",
  },
  COMPLETED: {
    code: "COMPLETED",
    label: "Completed",
    tone: "success",
    stageGroup: "Outcome",
    customerSummary: "Final certificate, card, or deliverable has been issued and handed over to the customer.",
    adminNote: "Distinct from Applied: end-to-end fulfilment and customer delivery are finished.",
  },
  REJECTED: {
    code: "REJECTED",
    label: "Rejected",
    tone: "danger",
    stageGroup: "Outcome",
    customerSummary: "Application could not be approved; review remarks and refund eligibility apply.",
    adminNote: "Closed with rejection reason and optional re-application guidance.",
  },
  REFUNDED: {
    code: "REFUNDED",
    label: "Refunded",
    tone: "refund",
    stageGroup: "Outcome",
    customerSummary: "Applicable refund has been processed back to the original payment source.",
    adminNote: "Settlement reference logged per refund policy.",
  },
});

export const APPLICATION_STATUS_ORDER: readonly ApplicationLifecycleStatus[] = Object.freeze([
  "DRAFT",
  "PAYMENT_PENDING",
  "PAYMENT_VERIFIED",
  "UNDER_REVIEW",
  "PROCESSING",
  "ADDITIONAL_DETAILS_REQUIRED",
  "APPLIED",
  "AWAITING_APPROVAL",
  "APPROVED",
  "COMPLETED",
  "REJECTED",
  "REFUNDED",
]);

export type PricingAvailabilityStatus = "ACTIVE" | "PAUSED" | "IN_PERSON_ONLY";

export interface OptionalChargeConfig {
  id: string;
  label: string;
  amountPaise: number;
  selectedByDefault?: boolean;
}

export interface DiscountConfig {
  id: string;
  label: string;
  amountPaise: number;
  active?: boolean;
}

export interface TaxConfig {
  enabled: boolean;
  label: string;
  amountPaise: number;
  note: string;
}

export interface PriceHistoryEntry {
  version: number;
  effectiveDate: string;
  governmentFeePaise: number;
  assistanceFeePaise: number;
  providerCostPaise: number;
  optionalChargesPaise: number;
  discountPaise: number;
  taxPaise: number;
  totalPayablePaise: number;
  estimatedMarginPaise: number;
  reason: string;
  updatedBy: string;
  updatedAt: string;
}

export interface AdminServicePricingRecord {
  slug: string;
  serviceName: string;
  categoryName: string;
  processingMode: string;
  availabilityStatus: PricingAvailabilityStatus;
  currentVersion: number;
  effectiveDate: string;
  governmentFeePaise: number;
  governmentFeeNote: string;
  assistanceFeePaise: number;
  providerCostPaise: number;
  optionalCharges: OptionalChargeConfig[];
  discount: DiscountConfig;
  tax: TaxConfig;
  lastChangeReason: string;
  priceHistory: PriceHistoryEntry[];
}

export interface SyntheticPriceSnapshotDemo {
  applicationRef: string;
  applicantDisplayName: string;
  serviceSlug: string;
  serviceName: string;
  status: ApplicationLifecycleStatus;
  snapshotBehavior: "LOCKED_EXISTING" | "FOLLOWS_LATEST" | "EXPIRED_RECALCULATION_REQUIRED";
  quotedVersion: number;
  quotedAt: string;
  quoteExpiresAt: string;
  quotedBreakdown: {
    governmentFeePaise: number;
    assistanceFeePaise: number;
    optionalTotalPaise: number;
    discountPaise: number;
    taxPaise: number;
    totalPayablePaise: number;
  };
  snapshotExplanation: string;
}

export interface CustomerPricingCalculationInput {
  governmentFeePaise: number;
  assistanceFeePaise: number;
  optionalTotalPaise: number;
  discountTotalPaise: number;
  taxPaise: number;
}

export interface CustomerPricingBreakdown {
  governmentFeePaise: number;
  assistanceFeePaise: number;
  optionalTotalPaise: number;
  discountTotalPaise: number;
  taxPaise: number;
  totalPayablePaise: number;
}

export function normalizePaise(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.max(0, Math.round(value));
}

export function rupeesToPaise(rupees: number): number {
  if (!Number.isFinite(rupees)) return 0;
  return Math.max(0, Math.round(rupees * 100));
}

export function formatPaiseToInr(paise: number): string {
  const safe = Math.round(Number.isFinite(paise) ? paise : 0);
  const sign = safe < 0 ? "-" : "";
  const abs = Math.abs(safe);
  const rupees = Math.floor(abs / 100);
  const rem = abs % 100;
  return `${sign}₹${rupees}.${String(rem).padStart(2, "0")}`;
}

export function calculateCustomerPricingPaise(
  input: CustomerPricingCalculationInput,
): CustomerPricingBreakdown {
  const governmentFeePaise = normalizePaise(input.governmentFeePaise);
  const assistanceFeePaise = normalizePaise(input.assistanceFeePaise);
  const optionalTotalPaise = normalizePaise(input.optionalTotalPaise);
  const discountTotalPaise = normalizePaise(input.discountTotalPaise);
  const taxPaise = normalizePaise(input.taxPaise);

  const rawTotal =
    governmentFeePaise + assistanceFeePaise + optionalTotalPaise + taxPaise - discountTotalPaise;
  const totalPayablePaise = Math.max(0, rawTotal);

  return {
    governmentFeePaise,
    assistanceFeePaise,
    optionalTotalPaise,
    discountTotalPaise,
    taxPaise,
    totalPayablePaise,
  };
}

export function calculateAdminMarginPaise(input: {
  assistanceFeePaise: number;
  optionalSelectedPaise: number;
  providerCostPaise: number;
  discountPaise: number;
}): { grossMarginPaise: number; marginPercentLabel: string } {
  const assistance = normalizePaise(input.assistanceFeePaise);
  const optional = normalizePaise(input.optionalSelectedPaise);
  const provider = normalizePaise(input.providerCostPaise);
  const discount = normalizePaise(input.discountPaise);

  const netStoreRevenuePaise = Math.max(0, assistance + optional - discount);
  const grossMarginPaise = netStoreRevenuePaise - provider;

  if (netStoreRevenuePaise <= 0) {
    return { grossMarginPaise, marginPercentLabel: "0%" };
  }
  const pct = Math.round((grossMarginPaise / netStoreRevenuePaise) * 100);
  return { grossMarginPaise, marginPercentLabel: `${pct}%` };
}

export const SYNTHETIC_ADMIN_PRICING_RECORDS: AdminServicePricingRecord[] = [
  {
    slug: "income-certificate-preview",
    serviceName: "Income Certificate Application",
    categoryName: "CSC Government Services",
    processingMode: "MANUAL",
    availabilityStatus: "ACTIVE",
    currentVersion: 2,
    effectiveDate: "2026-12-10",
    governmentFeePaise: 3000,
    governmentFeeNote: "Illustrative statutory portal placeholder (not an official government rate)",
    assistanceFeePaise: 7000,
    providerCostPaise: 1500,
    optionalCharges: [
      { id: "printed-laminated-copy", label: "Printed & Laminated Delivery Copy", amountPaise: 4000, selectedByDefault: false },
      { id: "priority-precheck", label: "Desk Document Pre-Verification", amountPaise: 2000, selectedByDefault: false },
    ],
    discount: {
      id: "bpl-concession",
      label: "Illustrative BPL / Student Concession",
      amountPaise: 2000,
      active: false,
    },
    tax: {
      enabled: false,
      label: "Applicable Taxes (Placeholder — Configure in Production)",
      amountPaise: 0,
      note: "No statutory tax rate is invented in preview mode.",
    },
    lastChangeReason: "Updated desk verification allowance and separated laminated copy add-on (Synthetic preview)",
    priceHistory: [
      {
        version: 2,
        effectiveDate: "2026-12-10",
        governmentFeePaise: 3000,
        assistanceFeePaise: 7000,
        providerCostPaise: 1500,
        optionalChargesPaise: 0,
        discountPaise: 0,
        taxPaise: 0,
        totalPayablePaise: 10000,
        estimatedMarginPaise: 5500,
        reason: "Updated desk verification allowance and separated laminated copy add-on (Synthetic preview)",
        updatedBy: "Admin Preview Operator",
        updatedAt: "2026-12-10 10:30 IST",
      },
      {
        version: 1,
        effectiveDate: "2026-11-01",
        governmentFeePaise: 3000,
        assistanceFeePaise: 6000,
        providerCostPaise: 1500,
        optionalChargesPaise: 0,
        discountPaise: 0,
        taxPaise: 0,
        totalPayablePaise: 9000,
        estimatedMarginPaise: 4500,
        reason: "Initial synthetic baseline pricing",
        updatedBy: "Admin Preview Operator",
        updatedAt: "2026-11-01 09:00 IST",
      },
    ],
  },
  {
    slug: "pan-application-hybrid-preview",
    serviceName: "New PAN Card (Form 49A) Assistance",
    categoryName: "PAN, Voter & ID Cards",
    processingMode: "HYBRID",
    availabilityStatus: "ACTIVE",
    currentVersion: 1,
    effectiveDate: "2026-12-01",
    governmentFeePaise: 10700,
    governmentFeeNote: "Illustrative portal processing placeholder",
    assistanceFeePaise: 9000,
    providerCostPaise: 2500,
    optionalCharges: [
      { id: "photo-scan-kit", label: "Passport Photo Resize & Signature Scan", amountPaise: 3000, selectedByDefault: false },
    ],
    discount: {
      id: "student-concession",
      label: "Illustrative Fee Concession",
      amountPaise: 0,
      active: false,
    },
    tax: {
      enabled: false,
      label: "Applicable Taxes (Placeholder — Configure in Production)",
      amountPaise: 0,
      note: "No statutory tax rate is invented in preview mode.",
    },
    lastChangeReason: "Initial synthetic baseline tariff for Hybrid PAN workflow",
    priceHistory: [
      {
        version: 1,
        effectiveDate: "2026-12-01",
        governmentFeePaise: 10700,
        assistanceFeePaise: 9000,
        providerCostPaise: 2500,
        optionalChargesPaise: 0,
        discountPaise: 0,
        taxPaise: 0,
        totalPayablePaise: 19700,
        estimatedMarginPaise: 6500,
        reason: "Initial synthetic baseline tariff for Hybrid PAN workflow",
        updatedBy: "Admin Preview Operator",
        updatedAt: "2026-12-01 11:15 IST",
      },
    ],
  },
  {
    slug: "document-print-bundle-preview",
    serviceName: "Document Print & Spiral Binding Bundle",
    categoryName: "Xerox & Printing",
    processingMode: "AUTOMATIC_LOCAL",
    availabilityStatus: "ACTIVE",
    currentVersion: 1,
    effectiveDate: "2026-12-05",
    governmentFeePaise: 0,
    governmentFeeNote: "No statutory fee — direct studio service",
    assistanceFeePaise: 5000,
    providerCostPaise: 1800,
    optionalCharges: [
      { id: "spiral-bind-addon", label: "Spiral Binding & Clear Front Cover", amountPaise: 3500, selectedByDefault: true },
    ],
    discount: {
      id: "bulk-student-discount",
      label: "Illustrative Student Print Discount",
      amountPaise: 1000,
      active: false,
    },
    tax: {
      enabled: false,
      label: "Applicable Taxes (Placeholder — Configure in Production)",
      amountPaise: 0,
      note: "No statutory tax rate is invented in preview mode.",
    },
    lastChangeReason: "Initial studio print & binding bundle preview tariff",
    priceHistory: [
      {
        version: 1,
        effectiveDate: "2026-12-05",
        governmentFeePaise: 0,
        assistanceFeePaise: 5000,
        providerCostPaise: 1800,
        optionalChargesPaise: 3500,
        discountPaise: 0,
        taxPaise: 0,
        totalPayablePaise: 8500,
        estimatedMarginPaise: 6700,
        reason: "Initial studio print & binding bundle preview tariff",
        updatedBy: "Admin Preview Operator",
        updatedAt: "2026-12-05 14:20 IST",
      },
    ],
  },
  {
    slug: "rc-digital-status-preview",
    serviceName: "Vehicle RC Digital Status Summary",
    categoryName: "Driving Licence & RTO",
    processingMode: "AUTOMATIC_API",
    availabilityStatus: "ACTIVE",
    currentVersion: 1,
    effectiveDate: "2026-12-02",
    governmentFeePaise: 0,
    governmentFeeNote: "No statutory portal fee in this preview example",
    assistanceFeePaise: 2500,
    providerCostPaise: 500,
    optionalCharges: [],
    discount: {
      id: "none",
      label: "Promotional Waiver",
      amountPaise: 0,
      active: false,
    },
    tax: {
      enabled: false,
      label: "Applicable Taxes (Placeholder — Configure in Production)",
      amountPaise: 0,
      note: "No statutory tax rate is invented in preview mode.",
    },
    lastChangeReason: "Initial synthetic digital status summary tariff",
    priceHistory: [
      {
        version: 1,
        effectiveDate: "2026-12-02",
        governmentFeePaise: 0,
        assistanceFeePaise: 2500,
        providerCostPaise: 500,
        optionalChargesPaise: 0,
        discountPaise: 0,
        taxPaise: 0,
        totalPayablePaise: 2500,
        estimatedMarginPaise: 2000,
        reason: "Initial synthetic digital status summary tariff",
        updatedBy: "Admin Preview Operator",
        updatedAt: "2026-12-02 12:00 IST",
      },
    ],
  },
  {
    slug: "aadhaar-biometric-disabled-preview",
    serviceName: "Aadhaar Biometric Update",
    categoryName: "PAN, Voter & ID Cards",
    processingMode: "DISABLED",
    availabilityStatus: "IN_PERSON_ONLY",
    currentVersion: 1,
    effectiveDate: "2026-11-15",
    governmentFeePaise: 0,
    governmentFeeNote: "Official biometric fees apply directly at an authorized centre",
    assistanceFeePaise: 0,
    providerCostPaise: 0,
    optionalCharges: [],
    discount: {
      id: "none",
      label: "N/A",
      amountPaise: 0,
      active: false,
    },
    tax: {
      enabled: false,
      label: "Applicable Taxes",
      amountPaise: 0,
      note: "Online booking disabled.",
    },
    lastChangeReason: "In-person biometric service — online pricing disabled",
    priceHistory: [
      {
        version: 1,
        effectiveDate: "2026-11-15",
        governmentFeePaise: 0,
        assistanceFeePaise: 0,
        providerCostPaise: 0,
        optionalChargesPaise: 0,
        discountPaise: 0,
        taxPaise: 0,
        totalPayablePaise: 0,
        estimatedMarginPaise: 0,
        reason: "In-person biometric service — online pricing disabled",
        updatedBy: "Admin Preview Operator",
        updatedAt: "2026-11-15 10:00 IST",
      },
    ],
  },
];

export const SYNTHETIC_PRICE_SNAPSHOT_DEMOS: SyntheticPriceSnapshotDemo[] = [
  {
    applicationRef: "US-APP-2026-0891",
    applicantDisplayName: "Aarav S. (Synthetic)",
    serviceSlug: "income-certificate-preview",
    serviceName: "Income Certificate Application",
    status: "APPLIED",
    snapshotBehavior: "LOCKED_EXISTING",
    quotedVersion: 1,
    quotedAt: "2026-11-28 11:10 IST",
    quoteExpiresAt: "Locked at Payment Verification",
    quotedBreakdown: {
      governmentFeePaise: 3000,
      assistanceFeePaise: 6000,
      optionalTotalPaise: 0,
      discountPaise: 0,
      taxPaise: 0,
      totalPayablePaise: 9000,
    },
    snapshotExplanation:
      "Submitted before v2 was published. Retains original v1 quoted snapshot (₹90.00) regardless of subsequent administrator tariff updates.",
  },
  {
    applicationRef: "US-APP-2026-1042",
    applicantDisplayName: "Neha D. (Synthetic)",
    serviceSlug: "income-certificate-preview",
    serviceName: "Income Certificate Application",
    status: "DRAFT",
    snapshotBehavior: "FOLLOWS_LATEST",
    quotedVersion: 2,
    quotedAt: "Live Preview Draft",
    quoteExpiresAt: "Bound upon checkout lock",
    quotedBreakdown: {
      governmentFeePaise: 3000,
      assistanceFeePaise: 7000,
      optionalTotalPaise: 0,
      discountPaise: 0,
      taxPaise: 0,
      totalPayablePaise: 10000,
    },
    snapshotExplanation:
      "New unsubmitted application automatically adopts the latest published service price version whenever the administrator publishes an update.",
  },
  {
    applicationRef: "US-APP-2026-0764",
    applicantDisplayName: "Bikash K. (Synthetic)",
    serviceSlug: "income-certificate-preview",
    serviceName: "Income Certificate Application",
    status: "PAYMENT_PENDING",
    snapshotBehavior: "EXPIRED_RECALCULATION_REQUIRED",
    quotedVersion: 1,
    quotedAt: "2026-11-18 16:45 IST",
    quoteExpiresAt: "Expired on 2026-11-25 16:45 IST",
    quotedBreakdown: {
      governmentFeePaise: 3000,
      assistanceFeePaise: 6000,
      optionalTotalPaise: 0,
      discountPaise: 0,
      taxPaise: 0,
      totalPayablePaise: 9000,
    },
    snapshotExplanation:
      "Quotation window expired before payment was completed. Must recalculate against the latest published version and obtain explicit customer confirmation before checkout.",
  },
];

export const ADMIN_PRICING_CATEGORIES: readonly string[] = Object.freeze(
  Array.from(new Set(SYNTHETIC_ADMIN_PRICING_RECORDS.map((r) => r.categoryName))),
);

export type AdminDocumentReviewStatus =
  | "PENDING_VERIFICATION"
  | "VERIFIED"
  | "REPLACEMENT_REQUESTED"
  | "MISSING";

export interface AdminApplicationDocumentItem {
  docId: string;
  title: string;
  required: boolean;
  fileName: string | null;
  fileSizeLabel: string | null;
  mimeType: string | null;
  uploadedAt: string | null;
  verificationStatus: AdminDocumentReviewStatus;
  malwareScanPlaceholder: string;
  operatorNote: string;
  replacementReason: string;
  secureViewEndpoint: string;
  secureDownloadEndpoint: string;
}

export interface AdminOfficialAcknowledgementMeta {
  fileName: string;
  fileSizeLabel: string;
  acknowledgementRef: string;
  uploadedAt: string;
  portalName: string;
}

export interface AdminApplicationDocumentPackage {
  applicationRef: string;
  applicantDisplayName: string;
  serviceSlug: string;
  serviceName: string;
  applicationStatus: ApplicationLifecycleStatus;
  manualProcessingConsentConfirmed: boolean;
  manualProcessingConsentTimestamp: string;
  documents: AdminApplicationDocumentItem[];
  officialAcknowledgement: AdminOfficialAcknowledgementMeta | null;
}

export const SYNTHETIC_ADMIN_DOCUMENT_PACKAGES: AdminApplicationDocumentPackage[] = [
  {
    applicationRef: "US-APP-2026-0891",
    applicantDisplayName: "Aarav S. (Synthetic)",
    serviceSlug: "income-certificate-preview",
    serviceName: "Income Certificate Application",
    applicationStatus: "APPLIED",
    manualProcessingConsentConfirmed: true,
    manualProcessingConsentTimestamp: "2026-11-28 11:08 IST",
    documents: [
      {
        docId: "doc-identity",
        title: "Applicant Identity Document",
        required: true,
        fileName: "aarav_identity_synthetic.pdf",
        fileSizeLabel: "420 KB",
        mimeType: "application/pdf",
        uploadedAt: "2026-11-28 11:05 IST",
        verificationStatus: "VERIFIED",
        malwareScanPlaceholder: "Stage 16F Security Gate (Scan & RBAC pending)",
        operatorNote: "Clear front and back synthetic ID scan verified.",
        replacementReason: "",
        secureViewEndpoint: "/admin/applications/US-APP-2026-0891/documents/doc-identity/view",
        secureDownloadEndpoint: "/admin/applications/US-APP-2026-0891/documents/doc-identity/download",
      },
      {
        docId: "doc-residence",
        title: "Residence / Address Proof",
        required: true,
        fileName: "aarav_residence_bill_synthetic.jpg",
        fileSizeLabel: "315 KB",
        mimeType: "image/jpeg",
        uploadedAt: "2026-11-28 11:06 IST",
        verificationStatus: "VERIFIED",
        malwareScanPlaceholder: "Stage 16F Security Gate (Scan & RBAC pending)",
        operatorNote: "Address matches application ward details.",
        replacementReason: "",
        secureViewEndpoint: "/admin/applications/US-APP-2026-0891/documents/doc-residence/view",
        secureDownloadEndpoint: "/admin/applications/US-APP-2026-0891/documents/doc-residence/download",
      },
      {
        docId: "doc-salary-slip",
        title: "Latest Salary Slip / Employer Letter",
        required: true,
        fileName: "aarav_salary_slip_synthetic.pdf",
        fileSizeLabel: "210 KB",
        mimeType: "application/pdf",
        uploadedAt: "2026-11-28 11:07 IST",
        verificationStatus: "PENDING_VERIFICATION",
        malwareScanPlaceholder: "Stage 16F Security Gate (Scan & RBAC pending)",
        operatorNote: "Awaiting operator check of monthly deduction column.",
        replacementReason: "",
        secureViewEndpoint: "/admin/applications/US-APP-2026-0891/documents/doc-salary-slip/view",
        secureDownloadEndpoint: "/admin/applications/US-APP-2026-0891/documents/doc-salary-slip/download",
      },
    ],
    officialAcknowledgement: {
      fileName: "edistrict_ack_US-APP-2026-0891_synthetic.pdf",
      fileSizeLabel: "148 KB",
      acknowledgementRef: "EDIST-ACK-2026-009841 (Synthetic)",
      uploadedAt: "2026-11-29 15:20 IST",
      portalName: "Assam e-District (Synthetic Preview)",
    },
  },
  {
    applicationRef: "US-APP-2026-1042",
    applicantDisplayName: "Neha D. (Synthetic)",
    serviceSlug: "pan-application-hybrid-preview",
    serviceName: "New PAN Card (Form 49A) Assistance",
    applicationStatus: "ADDITIONAL_DETAILS_REQUIRED",
    manualProcessingConsentConfirmed: true,
    manualProcessingConsentTimestamp: "2026-12-10 09:42 IST",
    documents: [
      {
        docId: "doc-pan-id",
        title: "Identity & Date-of-Birth Proof",
        required: true,
        fileName: "neha_dob_proof_synthetic.pdf",
        fileSizeLabel: "380 KB",
        mimeType: "application/pdf",
        uploadedAt: "2026-12-10 09:40 IST",
        verificationStatus: "VERIFIED",
        malwareScanPlaceholder: "Stage 16F Security Gate (Scan & RBAC pending)",
        operatorNote: "DOB clearly readable.",
        replacementReason: "",
        secureViewEndpoint: "/admin/applications/US-APP-2026-1042/documents/doc-pan-id/view",
        secureDownloadEndpoint: "/admin/applications/US-APP-2026-1042/documents/doc-pan-id/download",
      },
      {
        docId: "doc-pan-photo",
        title: "Passport Photograph & Signature Sheet",
        required: true,
        fileName: "neha_photo_sheet_blurry_synthetic.png",
        fileSizeLabel: "92 KB",
        mimeType: "image/png",
        uploadedAt: "2026-12-10 09:41 IST",
        verificationStatus: "REPLACEMENT_REQUESTED",
        malwareScanPlaceholder: "Stage 16F Security Gate (Scan & RBAC pending)",
        operatorNote: "Signature border clipped; replacement requested.",
        replacementReason: "Please upload an uncropped 300 DPI signature & photo scan on white paper.",
        secureViewEndpoint: "/admin/applications/US-APP-2026-1042/documents/doc-pan-photo/view",
        secureDownloadEndpoint: "/admin/applications/US-APP-2026-1042/documents/doc-pan-photo/download",
      },
    ],
    officialAcknowledgement: null,
  },
  {
    applicationRef: "US-APP-2026-0764",
    applicantDisplayName: "Bikash K. (Synthetic)",
    serviceSlug: "income-certificate-preview",
    serviceName: "Income Certificate Application",
    applicationStatus: "PAYMENT_VERIFIED",
    manualProcessingConsentConfirmed: true,
    manualProcessingConsentTimestamp: "2026-12-12 14:15 IST",
    documents: [
      {
        docId: "doc-identity",
        title: "Applicant Identity Document",
        required: true,
        fileName: "bikash_id_synthetic.pdf",
        fileSizeLabel: "512 KB",
        mimeType: "application/pdf",
        uploadedAt: "2026-12-12 14:12 IST",
        verificationStatus: "PENDING_VERIFICATION",
        malwareScanPlaceholder: "Stage 16F Security Gate (Scan & RBAC pending)",
        operatorNote: "Queued for initial desk review.",
        replacementReason: "",
        secureViewEndpoint: "/admin/applications/US-APP-2026-0764/documents/doc-identity/view",
        secureDownloadEndpoint: "/admin/applications/US-APP-2026-0764/documents/doc-identity/download",
      },
      {
        docId: "doc-residence",
        title: "Residence / Address Proof",
        required: true,
        fileName: null,
        fileSizeLabel: null,
        mimeType: null,
        uploadedAt: null,
        verificationStatus: "MISSING",
        malwareScanPlaceholder: "Awaiting customer upload",
        operatorNote: "Mandatory residence proof missing from submission package.",
        replacementReason: "Mandatory residence proof not uploaded yet.",
        secureViewEndpoint: "/admin/applications/US-APP-2026-0764/documents/doc-residence/view",
        secureDownloadEndpoint: "/admin/applications/US-APP-2026-0764/documents/doc-residence/download",
      },
    ],
    officialAcknowledgement: null,
  },
];

