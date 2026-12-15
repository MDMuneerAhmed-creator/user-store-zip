import {
  ApplicationProcessingMode,
  DynamicFieldType,
  DynamicFormField,
  DocumentRequirementItem,
  FieldCondition,
  FieldOption,
  PROCESSING_MODE_CATALOG,
  SYNTHETIC_APPLICATION_SERVICES,
} from "./applicationFixtures.js";

export type FormVersionStatus = "DRAFT" | "PUBLISHED" | "ARCHIVED";

export type SensitivityClassification =
  | "PUBLIC"
  | "INTERNAL"
  | "PII_STANDARD"
  | "RESTRICTED_IDENTITY";

export type ConditionOperator =
  | "equals"
  | "not_equals"
  | "contains"
  | "is_empty"
  | "is_not_empty";

export type ConditionCombinator = "AND" | "OR";

export interface StructuredConditionRule {
  id: string;
  field: string;
  operator: ConditionOperator;
  value?: string;
}

export interface StructuredConditionGroup {
  combinator: ConditionCombinator;
  rules: StructuredConditionRule[];
}

export interface BuilderFormField {
  id: string;
  name: string;
  step: 2 | 3;
  type: DynamicFieldType;
  label: string;
  placeholder: string;
  description: string;
  required: boolean;
  minLength?: number;
  maxLength?: number;
  min?: number;
  max?: number;
  pattern?: string;
  accept?: string;
  options: FieldOption[];
  defaultValue: string;
  defaultValues?: string[];
  order: number;
  validationMessage: string;
  fullWidth: boolean;
  sensitivity: SensitivityClassification;
  conditionGroup: StructuredConditionGroup | null;
}

export interface BuilderDocumentRequirement {
  id: string;
  title: string;
  description: string;
  required: boolean;
  allowedFileTypes: string[];
  maxFileSizeMb: number;
  maxFileCount: number;
  order: number;
  conditionGroup: StructuredConditionGroup | null;
}

export interface FormVersionRecord {
  versionNumber: string;
  status: FormVersionStatus;
  updatedAt: string;
  updatedBy: string;
  changeSummary: string;
  fieldCount: number;
  documentCount: number;
}

export interface AdminManagedForm {
  slug: string;
  serviceName: string;
  formTitle: string;
  categoryName: string;
  iconKey: string;
  processingMode: ApplicationProcessingMode;
  status: FormVersionStatus;
  currentVersion: string;
  updatedAt: string;
  description: string;
  fields: BuilderFormField[];
  documents: BuilderDocumentRequirement[];
  versions: FormVersionRecord[];
}

export interface UnconfiguredServiceItem {
  slug: string;
  serviceName: string;
  categoryName: string;
  iconKey: string;
  processingMode: ApplicationProcessingMode;
  description: string;
}

export type PaletteItemKind = DynamicFieldType | "conditional_field" | "document_requirement";

export interface BuilderPaletteItem {
  kind: PaletteItemKind;
  label: string;
  group: "Basic Inputs" | "Choices & Files" | "Structure & Logic";
  description: string;
  defaultStep: 2 | 3 | 4;
}

export const SENSITIVITY_LABELS: Readonly<
  Record<SensitivityClassification, { label: string; badgeTone: string; guidance: string }>
> = Object.freeze({
  PUBLIC: {
    label: "Public / Non-Sensitive",
    badgeTone: "neutral",
    guidance: "General service preferences or non-identifying selections.",
  },
  INTERNAL: {
    label: "Internal Workflow",
    badgeTone: "blue",
    guidance: "Operational flags or helper notes used by the store desk.",
  },
  PII_STANDARD: {
    label: "Standard Personal Info",
    badgeTone: "amber",
    guidance: "Applicant name, contact number, email, or local address.",
  },
  RESTRICTED_IDENTITY: {
    label: "Sensitive / Restricted Notice",
    badgeTone: "red",
    guidance: "Subject to strict handling & redaction policies in Stage 16F.",
  },
});

export const BUILDER_FIELD_PALETTE: BuilderPaletteItem[] = [
  {
    kind: "text",
    label: "Short Text",
    group: "Basic Inputs",
    description: "Single-line text input with length and pattern rules.",
    defaultStep: 3,
  },
  {
    kind: "textarea",
    label: "Long Text",
    group: "Basic Inputs",
    description: "Multi-line remarks or detailed description box.",
    defaultStep: 3,
  },
  {
    kind: "email",
    label: "Email",
    group: "Basic Inputs",
    description: "Validated email address field for status updates.",
    defaultStep: 2,
  },
  {
    kind: "mobile",
    label: "Mobile Number",
    group: "Basic Inputs",
    description: "10-digit Indian mobile number input.",
    defaultStep: 2,
  },
  {
    kind: "number",
    label: "Number",
    group: "Basic Inputs",
    description: "Numeric quantity or declared amount with min/max bounds.",
    defaultStep: 3,
  },
  {
    kind: "date",
    label: "Date",
    group: "Basic Inputs",
    description: "Calendar date picker (birth date, issue date, etc.).",
    defaultStep: 2,
  },
  {
    kind: "select",
    label: "Dropdown",
    group: "Choices & Files",
    description: "Single-select dropdown menu with configurable options.",
    defaultStep: 3,
  },
  {
    kind: "radio",
    label: "Radio Buttons",
    group: "Choices & Files",
    description: "Visible option cards for mutually exclusive choices.",
    defaultStep: 3,
  },
  {
    kind: "checkbox",
    label: "Checkboxes",
    group: "Choices & Files",
    description: "Multi-select option checklist (e.g. optional add-ons).",
    defaultStep: 3,
  },
  {
    kind: "address",
    label: "Address",
    group: "Choices & Files",
    description: "Structured street, village/town, district, state, and PIN.",
    defaultStep: 2,
  },
  {
    kind: "file",
    label: "File Upload",
    group: "Choices & Files",
    description: "Inline attachment input slot (preview configuration only).",
    defaultStep: 3,
  },
  {
    kind: "consent",
    label: "Consent Checkbox",
    group: "Choices & Files",
    description: "Mandatory applicant declaration acknowledgement.",
    defaultStep: 3,
  },
  {
    kind: "section_heading",
    label: "Section Heading",
    group: "Structure & Logic",
    description: "Visual divider and subtitle grouping related fields.",
    defaultStep: 3,
  },
  {
    kind: "info_message",
    label: "Informational Message",
    group: "Structure & Logic",
    description: "Highlighted guidance banner inside the form step.",
    defaultStep: 3,
  },
  {
    kind: "conditional_field",
    label: "Conditional Field",
    group: "Structure & Logic",
    description: "Pre-wired dependent field controlled by a logic rule.",
    defaultStep: 3,
  },
  {
    kind: "document_requirement",
    label: "Document Requirement",
    group: "Structure & Logic",
    description: "Adds a configurable supporting document checklist item.",
    defaultStep: 4,
  },
];

function convertLegacyCondition(
  cond: FieldCondition | undefined,
  seedId: string,
): StructuredConditionGroup | null {
  if (!cond || !cond.field) return null;
  if (typeof cond.equals === "string") {
    return {
      combinator: "AND",
      rules: [
        {
          id: `${seedId}_r1`,
          field: cond.field,
          operator: "equals",
          value: cond.equals,
        },
      ],
    };
  }
  if (Array.isArray(cond.in) && cond.in.length > 0) {
    return {
      combinator: "OR",
      rules: cond.in.map((val, idx) => ({
        id: `${seedId}_r${idx + 1}`,
        field: cond.field,
        operator: "equals" as const,
        value: val,
      })),
    };
  }
  if (typeof cond.checked === "boolean") {
    return {
      combinator: "AND",
      rules: [
        {
          id: `${seedId}_r1`,
          field: cond.field,
          operator: cond.checked ? "is_not_empty" : "is_empty",
          value: "",
        },
      ],
    };
  }
  return null;
}

function inferSensitivity(field: DynamicFormField): SensitivityClassification {
  const lower = `${field.name} ${field.label}`.toLowerCase();
  if (field.type === "section_heading" || field.type === "info_message" || field.type === "consent") {
    return "PUBLIC";
  }
  if (
    field.type === "email" ||
    field.type === "mobile" ||
    field.type === "address" ||
    field.type === "date" ||
    lower.includes("applicant") ||
    lower.includes("name")
  ) {
    return "PII_STANDARD";
  }
  if (lower.includes("salary") || lower.includes("income") || field.type === "file") {
    return "RESTRICTED_IDENTITY";
  }
  return "INTERNAL";
}

function convertField(field: DynamicFormField, index: number): BuilderFormField {
  return {
    id: field.id,
    name: field.name,
    step: field.step,
    type: field.type,
    label: field.label,
    placeholder: field.placeholder ?? "",
    description: field.description ?? "",
    required: Boolean(field.required),
    minLength: undefined,
    maxLength: field.maxLength,
    min: field.min,
    max: field.max,
    pattern: field.pattern,
    accept: field.accept,
    options: (field.options ?? []).map((opt) => ({
      value: opt.value,
      label: opt.label,
      hint: opt.hint,
    })),
    defaultValue: typeof field.defaultValue === "string" ? field.defaultValue : "",
    defaultValues: Array.isArray(field.defaultValue) ? [...field.defaultValue] : undefined,
    order: index + 1,
    validationMessage: field.validationMessage ?? "",
    fullWidth: Boolean(field.fullWidth),
    sensitivity: inferSensitivity(field),
    conditionGroup: convertLegacyCondition(field.condition, field.id),
  };
}

function parseMaxSizeMb(label: string): number {
  const match = label.match(/(\d+(?:\.\d+)?)/);
  if (!match) return 2;
  const parsed = Number(match[1]);
  return Number.isFinite(parsed) && parsed > 0 ? Math.min(10, Math.max(1, Math.round(parsed))) : 2;
}

function convertDocument(doc: DocumentRequirementItem, index: number): BuilderDocumentRequirement {
  const allowedFileTypes = doc.allowedFormats
    .split(",")
    .map((s) => s.trim().toUpperCase())
    .filter(Boolean);
  return {
    id: doc.id,
    title: doc.title,
    description: doc.description,
    required: doc.required,
    allowedFileTypes: allowedFileTypes.length > 0 ? allowedFileTypes : ["PDF", "JPG", "PNG"],
    maxFileSizeMb: parseMaxSizeMb(doc.maxSizeLabel),
    maxFileCount: 1,
    order: index + 1,
    conditionGroup: convertLegacyCondition(doc.condition, doc.id),
  };
}

const STAGE_16A_DERIVED_FORMS: AdminManagedForm[] = SYNTHETIC_APPLICATION_SERVICES.map((svc, idx) => {
  const fields = svc.fields.map(convertField);
  const documents = svc.documents.map(convertDocument);
  const status: FormVersionStatus =
    svc.slug === "rc-digital-status-preview" ? "DRAFT" : "PUBLISHED";
  const currentVersion = status === "DRAFT" ? "v1.2" : idx === 0 ? "v2.0" : "v1.0";

  const versions: FormVersionRecord[] =
    idx === 0
      ? [
          {
            versionNumber: "v2.1",
            status: "DRAFT",
            updatedAt: "2026-12-14 14:30",
            updatedBy: "Admin Studio (Preview)",
            changeSummary: "Added conditional student bonafide checklist rule",
            fieldCount: fields.length,
            documentCount: documents.length,
          },
          {
            versionNumber: "v2.0",
            status: "PUBLISHED",
            updatedAt: "2026-12-10 11:15",
            updatedBy: "Admin Studio (Preview)",
            changeSummary: "Published Stage 16A multi-step income source workflow",
            fieldCount: fields.length,
            documentCount: documents.length,
          },
          {
            versionNumber: "v1.0",
            status: "ARCHIVED",
            updatedAt: "2026-11-28 09:40",
            updatedBy: "Admin Studio (Preview)",
            changeSummary: "Initial baseline intake layout (superseded)",
            fieldCount: Math.max(4, fields.length - 4),
            documentCount: 2,
          },
        ]
      : [
          {
            versionNumber: currentVersion,
            status,
            updatedAt: "2026-12-12 16:05",
            updatedBy: "Admin Studio (Preview)",
            changeSummary:
              status === "DRAFT"
                ? "Draft schema awaiting administrator publication check"
                : "Active schema synchronized with synthetic customer preview",
            fieldCount: fields.length,
            documentCount: documents.length,
          },
          {
            versionNumber: "v0.9",
            status: "ARCHIVED",
            updatedAt: "2026-11-22 10:20",
            updatedBy: "Admin Studio (Preview)",
            changeSummary: "Archived prototype schema",
            fieldCount: Math.max(3, fields.length - 2),
            documentCount: Math.max(0, documents.length - 1),
          },
        ];

  return {
    slug: svc.slug,
    serviceName: svc.name,
    formTitle: `${svc.shortTitle} Application Form`,
    categoryName: svc.categoryName,
    iconKey: svc.iconKey,
    processingMode: svc.processingMode,
    status,
    currentVersion,
    updatedAt: versions[0].updatedAt,
    description: svc.description,
    fields,
    documents,
    versions,
  };
});

const EXTRA_SYNTHETIC_FORMS: AdminManagedForm[] = [
  {
    slug: "caste-certificate-draft-preview",
    serviceName: "Caste / Community Certificate Application",
    formTitle: "Caste Certificate Intake Form",
    categoryName: "CSC Government Services",
    iconKey: "certificate",
    processingMode: "MANUAL",
    status: "DRAFT",
    currentVersion: "v0.4",
    updatedAt: "2026-12-14 09:15",
    description:
      "Draft synthetic schema configuring community category selection, lineage declaration, and conditional legacy proof uploads.",
    fields: [
      {
        id: "casteHeading",
        name: "casteHeading",
        step: 2,
        type: "section_heading",
        label: "Applicant Details",
        placeholder: "",
        description: "Synthetic draft fields only — do not enter real personal identifiers.",
        required: false,
        options: [],
        defaultValue: "",
        order: 1,
        validationMessage: "",
        fullWidth: true,
        sensitivity: "PUBLIC",
        conditionGroup: null,
      },
      {
        id: "applicantFullName",
        name: "applicantFullName",
        step: 2,
        type: "text",
        label: "Applicant Full Name",
        placeholder: "e.g. Ananya Gogoi",
        description: "Name as recorded in supporting school or revenue documents.",
        required: true,
        minLength: 2,
        maxLength: 100,
        options: [],
        defaultValue: "",
        order: 2,
        validationMessage: "Enter the applicant's full name.",
        fullWidth: false,
        sensitivity: "PII_STANDARD",
        conditionGroup: null,
      },
      {
        id: "applicantMobile",
        name: "applicantMobile",
        step: 2,
        type: "mobile",
        label: "Mobile Number",
        placeholder: "10-digit mobile number",
        description: "Contact number for desk follow-up.",
        required: true,
        maxLength: 10,
        pattern: "^[6-9][0-9]{9}$",
        options: [],
        defaultValue: "",
        order: 3,
        validationMessage: "Enter a valid 10-digit Indian mobile number.",
        fullWidth: false,
        sensitivity: "PII_STANDARD",
        conditionGroup: null,
      },
      {
        id: "communityCategory",
        name: "communityCategory",
        step: 3,
        type: "select",
        label: "Certificate Category",
        placeholder: "",
        description: "Select the community classification for this application.",
        required: true,
        options: [
          { value: "obc", label: "OBC / MOBC" },
          { value: "sc", label: "Scheduled Caste (SC)" },
          { value: "st", label: "Scheduled Tribe (ST)" },
        ],
        defaultValue: "obc",
        order: 4,
        validationMessage: "Choose a community category.",
        fullWidth: false,
        sensitivity: "RESTRICTED_IDENTITY",
        conditionGroup: null,
      },
      {
        id: "nonCreamyLayerFlag",
        name: "nonCreamyLayerFlag",
        step: 3,
        type: "radio",
        label: "Applying with Non-Creamy Layer (NCL) Declaration?",
        placeholder: "",
        description: "Shown when OBC / MOBC category is selected.",
        required: true,
        options: [
          { value: "yes", label: "Yes — Include NCL Checklist" },
          { value: "no", label: "No — Standard Certificate Only" },
        ],
        defaultValue: "yes",
        order: 5,
        validationMessage: "Select whether NCL applies.",
        fullWidth: true,
        sensitivity: "INTERNAL",
        conditionGroup: {
          combinator: "AND",
          rules: [
            {
              id: "caste_ncl_r1",
              field: "communityCategory",
              operator: "equals",
              value: "obc",
            },
          ],
        },
      },
      {
        id: "casteConsent",
        name: "casteConsent",
        step: 3,
        type: "consent",
        label: "I confirm this draft form configuration uses synthetic preview examples only.",
        placeholder: "",
        description: "",
        required: true,
        options: [],
        defaultValue: "",
        order: 6,
        validationMessage: "Please acknowledge the draft declaration.",
        fullWidth: true,
        sensitivity: "PUBLIC",
        conditionGroup: null,
      },
    ],
    documents: [
      {
        id: "doc-caste-residence",
        title: "Permanent Residence / Gaonburah Certificate",
        description: "Local residency verification checklist item.",
        required: true,
        allowedFileTypes: ["PDF", "JPG", "PNG"],
        maxFileSizeMb: 2,
        maxFileCount: 1,
        order: 1,
        conditionGroup: null,
      },
      {
        id: "doc-ncl-income",
        title: "Household Income Declaration for NCL",
        description: "Required conditionally when OBC + NCL declaration is Yes.",
        required: true,
        allowedFileTypes: ["PDF"],
        maxFileSizeMb: 2,
        maxFileCount: 2,
        order: 2,
        conditionGroup: {
          combinator: "AND",
          rules: [
            {
              id: "doc_ncl_r1",
              field: "communityCategory",
              operator: "equals",
              value: "obc",
            },
            {
              id: "doc_ncl_r2",
              field: "nonCreamyLayerFlag",
              operator: "equals",
              value: "yes",
            },
          ],
        },
      },
    ],
    versions: [
      {
        versionNumber: "v0.4",
        status: "DRAFT",
        updatedAt: "2026-12-14 09:15",
        updatedBy: "Admin Studio (Preview)",
        changeSummary: "Added AND conditional NCL document requirement",
        fieldCount: 6,
        documentCount: 2,
      },
    ],
  },
  {
    slug: "legacy-paper-form-archived-preview",
    serviceName: "Legacy Paper Xerox Walk-In Request",
    formTitle: "Legacy Walk-In Slip (Archived)",
    categoryName: "Xerox & Printing",
    iconKey: "printing",
    processingMode: "AUTOMATIC_LOCAL",
    status: "ARCHIVED",
    currentVersion: "v1.0",
    updatedAt: "2026-11-15 17:45",
    description:
      "Archived legacy print request slip replaced by the active Document Print & Spiral Binding Bundle.",
    fields: [
      {
        id: "legacyName",
        name: "legacyName",
        step: 2,
        type: "text",
        label: "Customer Name",
        placeholder: "e.g. Sample Visitor",
        description: "Name for counter pickup callout.",
        required: true,
        maxLength: 80,
        options: [],
        defaultValue: "",
        order: 1,
        validationMessage: "Enter a customer name.",
        fullWidth: false,
        sensitivity: "PII_STANDARD",
        conditionGroup: null,
      },
      {
        id: "legacyNotes",
        name: "legacyNotes",
        step: 3,
        type: "textarea",
        label: "Print Instructions",
        placeholder: "Single-sided or duplex preference",
        description: "",
        required: false,
        maxLength: 200,
        options: [],
        defaultValue: "",
        order: 2,
        validationMessage: "",
        fullWidth: true,
        sensitivity: "PUBLIC",
        conditionGroup: null,
      },
    ],
    documents: [],
    versions: [
      {
        versionNumber: "v1.0",
        status: "ARCHIVED",
        updatedAt: "2026-11-15 17:45",
        updatedBy: "Admin Studio (Preview)",
        changeSummary: "Archived in favor of Document Print & Spiral Binding Bundle",
        fieldCount: 2,
        documentCount: 0,
      },
    ],
  },
];

export const SYNTHETIC_ADMIN_FORMS: AdminManagedForm[] = [
  ...STAGE_16A_DERIVED_FORMS,
  ...EXTRA_SYNTHETIC_FORMS,
];

export const UNCONFIGURED_SYNTHETIC_SERVICES: UnconfiguredServiceItem[] = [
  {
    slug: "learners-licence-form2",
    serviceName: "Learner's Licence (Form 2) Assistance",
    categoryName: "Driving Licence & RTO",
    iconKey: "rto",
    processingMode: "HYBRID",
    description: "Parivahan Sarathi Form 2 intake, blood group, vehicle class selection, and slot preparation.",
  },
  {
    slug: "prc-domicile-certificate",
    serviceName: "Permanent Residence Certificate (PRC)",
    categoryName: "CSC Government Services",
    iconKey: "certificate",
    processingMode: "MANUAL",
    description: "Assam e-District PRC form with residency tenure and local ward verification checklist.",
  },
  {
    slug: "pm-kisan-ekyc-support",
    serviceName: "PM-KISAN Farmer Registration & e-KYC Help",
    categoryName: "Agriculture & Farmer Support",
    iconKey: "agriculture",
    processingMode: "MANUAL",
    description: "Farmer welfare scheme checklist with conditional land record and bank seeding verification.",
  },
  {
    slug: "voter-id-form8-correction",
    serviceName: "Voter ID Correction (Form 8)",
    categoryName: "PAN, Voter & ID Cards",
    iconKey: "id_cards",
    processingMode: "HYBRID",
    description: "Election Commission Form 8 field corrections and supporting proof checklist.",
  },
];

export const ADMIN_FORM_CATEGORIES: string[] = Array.from(
  new Set([
    ...SYNTHETIC_ADMIN_FORMS.map((f) => f.categoryName),
    ...UNCONFIGURED_SYNTHETIC_SERVICES.map((s) => s.categoryName),
  ]),
);

export function getAdminFormBySlug(slug: string): AdminManagedForm | undefined {
  return SYNTHETIC_ADMIN_FORMS.find((f) => f.slug === slug);
}

export function getUnconfiguredServiceBySlug(slug: string): UnconfiguredServiceItem | undefined {
  return UNCONFIGURED_SYNTHETIC_SERVICES.find((s) => s.slug === slug);
}

export function buildBlankAdminForm(service?: UnconfiguredServiceItem): AdminManagedForm {
  const baseSlug = service ? service.slug : "custom-service-form-preview";
  const baseName = service ? service.serviceName : "New Custom Service Form";
  const baseCategory = service ? service.categoryName : "CSC Government Services";
  const mode: ApplicationProcessingMode = service ? service.processingMode : "MANUAL";

  return {
    slug: baseSlug,
    serviceName: baseName,
    formTitle: `${baseName} Form`,
    categoryName: baseCategory,
    iconKey: service ? service.iconKey : "certificate",
    processingMode: mode,
    status: "DRAFT",
    currentVersion: "v1.0",
    updatedAt: "Just now (Preview)",
    description: service
      ? service.description
      : "Configure applicant fields, conditional visibility rules, and document checklist requirements.",
    fields: [
      {
        id: "applicantHeading",
        name: "applicantHeading",
        step: 2,
        type: "section_heading",
        label: "Applicant Information",
        placeholder: "",
        description: "Synthetic preview fields — avoid real personal identifiers.",
        required: false,
        options: [],
        defaultValue: "",
        order: 1,
        validationMessage: "",
        fullWidth: true,
        sensitivity: "PUBLIC",
        conditionGroup: null,
      },
      {
        id: "applicantFullName",
        name: "applicantFullName",
        step: 2,
        type: "text",
        label: "Applicant Full Name",
        placeholder: "e.g. Aarav Sharma",
        description: "",
        required: true,
        maxLength: 100,
        options: [],
        defaultValue: "",
        order: 2,
        validationMessage: "Please enter the applicant's full name.",
        fullWidth: false,
        sensitivity: "PII_STANDARD",
        conditionGroup: null,
      },
      {
        id: "applicantMobile",
        name: "applicantMobile",
        step: 2,
        type: "mobile",
        label: "Mobile Number",
        placeholder: "10-digit mobile number",
        description: "",
        required: true,
        maxLength: 10,
        pattern: "^[6-9][0-9]{9}$",
        options: [],
        defaultValue: "",
        order: 3,
        validationMessage: "Enter a valid 10-digit Indian mobile number.",
        fullWidth: false,
        sensitivity: "PII_STANDARD",
        conditionGroup: null,
      },
      {
        id: "previewConsent",
        name: "previewConsent",
        step: 3,
        type: "consent",
        label: "I confirm this form preview uses synthetic demonstration data only.",
        placeholder: "",
        description: "",
        required: true,
        options: [],
        defaultValue: "",
        order: 4,
        validationMessage: "Please accept this confirmation.",
        fullWidth: true,
        sensitivity: "PUBLIC",
        conditionGroup: null,
      },
    ],
    documents: [
      {
        id: "doc-supporting-id",
        title: "Applicant Identity Document",
        description: "Sample document checklist item.",
        required: true,
        allowedFileTypes: ["PDF", "JPG", "PNG"],
        maxFileSizeMb: 2,
        maxFileCount: 1,
        order: 1,
        conditionGroup: null,
      },
    ],
    versions: [
      {
        versionNumber: "v1.0",
        status: "DRAFT",
        updatedAt: "Just now (Preview)",
        updatedBy: "Admin Studio (Preview)",
        changeSummary: "Initial draft created in Stage 16B builder",
        fieldCount: 4,
        documentCount: 1,
      },
    ],
  };
}

export function evaluateStructuredConditionGroup(
  group: StructuredConditionGroup | null | undefined,
  values: Record<string, string | string[] | boolean | undefined>,
): boolean {
  if (!group || !Array.isArray(group.rules) || group.rules.length === 0) {
    return true;
  }

  const evalRule = (rule: StructuredConditionRule): boolean => {
    const raw = values[rule.field];
    const normalized = Array.isArray(raw)
      ? raw.join(",")
      : typeof raw === "boolean"
        ? (raw ? "true" : "")
        : String(raw ?? "").trim();
    const target = String(rule.value ?? "").trim();

    switch (rule.operator) {
      case "equals":
        return Array.isArray(raw) ? raw.includes(target) : normalized === target;
      case "not_equals":
        return Array.isArray(raw) ? !raw.includes(target) : normalized !== target;
      case "contains":
        return normalized.toLowerCase().includes(target.toLowerCase());
      case "is_empty":
        return normalized.length === 0;
      case "is_not_empty":
        return normalized.length > 0;
      default:
        return true;
    }
  };

  if (group.combinator === "OR") {
    return group.rules.some(evalRule);
  }
  return group.rules.every(evalRule);
}

export function summarizeConditionGroup(group: StructuredConditionGroup | null | undefined): string {
  if (!group || !Array.isArray(group.rules) || group.rules.length === 0) {
    return "Always visible";
  }
  const opLabels: Record<ConditionOperator, string> = {
    equals: "equals",
    not_equals: "does not equal",
    contains: "contains",
    is_empty: "is empty",
    is_not_empty: "is not empty",
  };
  const joiner = group.combinator === "OR" ? " OR " : " AND ";
  return group.rules
    .map((r) => {
      const op = opLabels[r.operator] || r.operator;
      if (r.operator === "is_empty" || r.operator === "is_not_empty") {
        return `${r.field || "(select field)"} ${op}`;
      }
      return `${r.field || "(select field)"} ${op} "${r.value ?? ""}"`;
    })
    .join(joiner);
}

export { PROCESSING_MODE_CATALOG };
