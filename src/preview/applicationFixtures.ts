export type ApplicationProcessingMode =
  | "MANUAL"
  | "AUTOMATIC_API"
  | "AUTOMATIC_LOCAL"
  | "HYBRID"
  | "DISABLED";

export type DynamicFieldType =
  | "text"
  | "email"
  | "mobile"
  | "number"
  | "date"
  | "textarea"
  | "select"
  | "radio"
  | "checkbox"
  | "address"
  | "file"
  | "section_heading"
  | "info_message"
  | "consent";

export interface FieldCondition {
  field: string;
  equals?: string;
  in?: string[];
  checked?: boolean;
}

export interface FieldOption {
  value: string;
  label: string;
  hint?: string;
  feeAdjustment?: number;
  discountAmount?: number;
}

export interface DynamicFormField {
  id: string;
  name: string;
  step: 2 | 3;
  type: DynamicFieldType;
  label: string;
  placeholder?: string;
  description?: string;
  required?: boolean;
  min?: number;
  max?: number;
  maxLength?: number;
  pattern?: string;
  accept?: string;
  options?: FieldOption[];
  defaultValue?: string | string[] | boolean;
  condition?: FieldCondition;
  validationMessage?: string;
  fullWidth?: boolean;
}

export type DocumentVerificationStatus =
  | "NOT_UPLOADED"
  | "PENDING_VERIFICATION"
  | "VERIFIED"
  | "REPLACEMENT_REQUESTED";

export interface DocumentVerificationStatusMeta {
  code: DocumentVerificationStatus;
  label: string;
  tone: "missing" | "pending" | "verified" | "replacement";
  description: string;
}

export const DOCUMENT_VERIFICATION_STATUS_META: Readonly<
  Record<DocumentVerificationStatus, DocumentVerificationStatusMeta>
> = Object.freeze({
  NOT_UPLOADED: {
    code: "NOT_UPLOADED",
    label: "Not Uploaded",
    tone: "missing",
    description: "No file staged yet. Upload or attach a synthetic sample before submission.",
  },
  PENDING_VERIFICATION: {
    code: "PENDING_VERIFICATION",
    label: "Pending Verification",
    tone: "pending",
    description: "Staged in preview memory. Actual storage, malware scan & desk check run in Stage 16F.",
  },
  VERIFIED: {
    code: "VERIFIED",
    label: "Verified",
    tone: "verified",
    description: "Synthetic preview verification passed; format and clarity accepted.",
  },
  REPLACEMENT_REQUESTED: {
    code: "REPLACEMENT_REQUESTED",
    label: "Replacement Requested",
    tone: "replacement",
    description: "Clearer or updated scan requested before official filing.",
  },
});

export interface DocumentRequirementItem {
  id: string;
  title: string;
  description: string;
  allowedFormats: string;
  maxSizeLabel: string;
  required: boolean;
  condition?: FieldCondition;
  defaultVerificationStatus?: DocumentVerificationStatus;
  verificationNote?: string;
  syntheticSampleFile?: {
    name: string;
    sizeLabel: string;
    mimeLabel?: string;
    previewSummary?: string;
  };
}

export interface IllustrativePricingConfig {
  governmentFee: number;
  governmentFeePaise: number;
  governmentFeeNote: string;
  assistanceFee: number;
  assistanceFeePaise: number;
  taxPaise: number;
  taxLabel?: string;
  taxNote?: string;
  optionalCharges: Array<{
    id: string;
    label: string;
    amount: number;
    amountPaise: number;
    linkedOptionField?: string;
    linkedOptionValue?: string;
  }>;
  discounts: Array<{
    id: string;
    label: string;
    amount: number;
    amountPaise: number;
    condition: FieldCondition;
  }>;
  disclaimer: string;
}

export interface ProcessingModeMeta {
  code: ApplicationProcessingMode;
  badgeLabel: string;
  customerTitle: string;
  customerDescription: string;
  tone: "manual" | "auto-api" | "auto-local" | "hybrid" | "disabled";
}

export interface SyntheticApplicationService {
  slug: string;
  applicationReferencePreview: string;
  name: string;
  shortTitle: string;
  categoryName: string;
  iconKey: string;
  processingMode: ApplicationProcessingMode;
  estimatedProcessingTime: string;
  description: string;
  customerInstructions: string[];
  serviceNotes: string[];
  eligibilityHighlights: string[];
  pricing: IllustrativePricingConfig;
  fields: DynamicFormField[];
  documents: DocumentRequirementItem[];
  supportPhone: string;
  supportWhatsappMessage: string;
  syntheticPreset: Record<string, string | string[] | boolean>;
}

export const PROCESSING_MODE_CATALOG: Readonly<
  Record<ApplicationProcessingMode, ProcessingModeMeta>
> = Object.freeze({
  MANUAL: {
    code: "MANUAL",
    badgeLabel: "Guided Desk Review",
    customerTitle: "Prepared & Verified by User Store",
    customerDescription:
      "Our service desk reviews your details, verifies your document checklist, and assists with submission on the official portal.",
    tone: "manual",
  },
  AUTOMATIC_API: {
    code: "AUTOMATIC_API",
    badgeLabel: "Instant Digital Check",
    customerTitle: "Automated Status & Record Lookup",
    customerDescription:
      "Your request is checked digitally once submitted, reducing manual waiting time. Live external lookups are inactive in preview mode.",
    tone: "auto-api",
  },
  AUTOMATIC_LOCAL: {
    code: "AUTOMATIC_LOCAL",
    badgeLabel: "Instant Studio Processing",
    customerTitle: "Processed Directly at User Store",
    customerDescription:
      "Your print, PDF, or formatting order is prepared directly at User Store with quick turnaround and zero third-party portal wait.",
    tone: "auto-local",
  },
  HYBRID: {
    code: "HYBRID",
    badgeLabel: "Digital + Desk Verification",
    customerTitle: "Combined Digital Intake & Store Review",
    customerDescription:
      "Your application details are structured digitally first and then verified by our store team before final portal filing.",
    tone: "hybrid",
  },
  DISABLED: {
    code: "DISABLED",
    badgeLabel: "In-Person Authority Only",
    customerTitle: "Online Submission Currently Unavailable",
    customerDescription:
      "This service cannot be submitted online here because physical biometric or official centre attendance is mandatory.",
    tone: "disabled",
  },
});

const COMMON_APPLICANT_FIELDS: DynamicFormField[] = [
  {
    id: "applicantHeading",
    name: "applicantHeading",
    step: 2,
    type: "section_heading",
    label: "Primary Applicant Information",
    description:
      "Synthetic preview inputs only — do not enter real Aadhaar, PAN, or sensitive personal numbers.",
    fullWidth: true,
  },
  {
    id: "applicantFullName",
    name: "applicantFullName",
    step: 2,
    type: "text",
    label: "Applicant Full Name",
    placeholder: "e.g. Aarav Sharma",
    description: "Enter the full name as it should appear on the synthetic preview.",
    required: true,
    maxLength: 100,
    validationMessage: "Please enter the applicant's full name.",
  },
  {
    id: "applicantEmail",
    name: "applicantEmail",
    step: 2,
    type: "email",
    label: "Email Address",
    placeholder: "e.g. aarav.preview@example.invalid",
    description: "Used for status summary preview notifications.",
    required: true,
    maxLength: 160,
    validationMessage: "Please enter a valid email address.",
  },
  {
    id: "applicantMobile",
    name: "applicantMobile",
    step: 2,
    type: "mobile",
    label: "Mobile Number",
    placeholder: "10-digit mobile number",
    description: "Indian 10-digit mobile number format for preview demonstration.",
    required: true,
    pattern: "^[6-9][0-9]{9}$",
    maxLength: 10,
    validationMessage: "Enter a valid 10-digit Indian mobile number starting with 6–9.",
  },
  {
    id: "applicantDob",
    name: "applicantDob",
    step: 2,
    type: "date",
    label: "Date of Birth",
    description: "Select date of birth for eligibility preview.",
    required: true,
    validationMessage: "Please select a valid date of birth.",
  },
  {
    id: "applicantCategory",
    name: "applicantCategory",
    step: 2,
    type: "select",
    label: "Applicant Category",
    description:
      "Changing category demonstrates conditional document requirements and fee concession previews.",
    required: true,
    defaultValue: "general",
    options: [
      { value: "general", label: "General Applicant" },
      { value: "student", label: "Student / Scholarship Applicant" },
      { value: "bpl", label: "BPL / Priority Household Card Holder" },
      { value: "senior", label: "Senior Citizen (60+ years)" },
    ],
    validationMessage: "Please choose an applicant category.",
  },
  {
    id: "applicantAddress",
    name: "applicantAddress",
    step: 2,
    type: "address",
    label: "Current Residential Address",
    description: "Structured address composite component for local service area verification.",
    required: true,
    fullWidth: true,
    validationMessage: "Please complete all required address fields including a 6-digit PIN code.",
  },
];

export const SYNTHETIC_APPLICATION_SERVICES: SyntheticApplicationService[] = [
  {
    slug: "income-certificate-preview",
    applicationReferencePreview: "US-APP-2026-1042",
    name: "Income Certificate Application",
    shortTitle: "Income Certificate",
    categoryName: "CSC Government Services",
    iconKey: "income",
    processingMode: "MANUAL",
    estimatedProcessingTime: "7–15 working days (illustrative authority turnaround)",
    description:
      "Guided application preview for an Assam e-District Income Certificate, demonstrating conditional income source fields, dependent documents, and illustrative fee calculations.",
    customerInstructions: [
      "Keep clear, readable scans of identity and residence documents ready before visiting or confirming submission.",
      "Do not share OTPs, bank PINs, or original Aadhaar biometrics; only verified supporting copies are checked.",
      "After official filing ('Applied'), track status separately from final certificate handover ('Completed').",
    ],
    serviceNotes: [
      "This is a Stage 16A/16C frontend preview using isolated synthetic fixtures.",
      "No real e-District submission, file upload, or PostgreSQL write occurs.",
      "Illustrative fees shown below are sample placeholders; production pricing is fetched and verified server-side.",
    ],
    eligibilityHighlights: [
      "Resident within the applicable local revenue circle (synthetic demo)",
      "Valid household income details from salary, agriculture, or self-employment",
      "Supporting identity, residence, and local verification checklist",
    ],
    pricing: {
      governmentFee: 30,
      governmentFeePaise: 3000,
      governmentFeeNote: "Illustrative statutory portal fee placeholder (not an official rate)",
      assistanceFee: 70,
      assistanceFeePaise: 7000,
      taxPaise: 0,
      taxLabel: "Applicable Taxes (When Configured)",
      taxNote: "No tax rate invented in preview mode; shown only if configured.",
      optionalCharges: [
        {
          id: "printed-laminated-copy",
          label: "Printed & Laminated Delivery Copy",
          amount: 40,
          amountPaise: 4000,
          linkedOptionField: "optionalAddons",
          linkedOptionValue: "printed_copy",
        },
        {
          id: "priority-precheck",
          label: "Desk Document Pre-Verification",
          amount: 20,
          amountPaise: 2000,
          linkedOptionField: "optionalAddons",
          linkedOptionValue: "priority_precheck",
        },
      ],
      discounts: [
        {
          id: "bpl-concession",
          label: "Illustrative BPL / Student Concession",
          amount: 20,
          amountPaise: 2000,
          condition: { field: "applicantCategory", in: ["bpl", "student"] },
        },
      ],
      disclaimer:
        "Illustrative preview pricing only. Sample figures are not verified government charges; final fees will be loaded from PostgreSQL and validated server-side.",
    },
    fields: [
      ...COMMON_APPLICANT_FIELDS,
      {
        id: "incomeSectionHeading",
        name: "incomeSectionHeading",
        step: 3,
        type: "section_heading",
        label: "Household Income & Purpose Details",
        description: "Dependent fields and document rules update automatically as you select options.",
        fullWidth: true,
      },
      {
        id: "incomeInfoMessage",
        name: "incomeInfoMessage",
        step: 3,
        type: "info_message",
        label: "Synthetic Preview Guidance",
        description:
          "Try switching 'Primary Income Source' between Salaried, Agriculture, and Self-Employed to preview conditional form fields and document requirements.",
        fullWidth: true,
      },
      {
        id: "annualFamilyIncome",
        name: "annualFamilyIncome",
        step: 3,
        type: "number",
        label: "Declared Annual Family Income (INR)",
        placeholder: "e.g. 180000",
        description: "Enter total annual household income in whole rupees.",
        required: true,
        min: 0,
        max: 50000000,
        validationMessage: "Enter a valid annual family income amount (0 or higher).",
      },
      {
        id: "incomeSource",
        name: "incomeSource",
        step: 3,
        type: "radio",
        label: "Primary Income Source",
        description: "Reveals occupation-specific fields and supporting document requirements.",
        required: true,
        defaultValue: "salaried",
        options: [
          { value: "salaried", label: "Salaried Employment", hint: "Private or government payroll" },
          { value: "agriculture", label: "Agriculture & Allied", hint: "Farming, fishery, or livestock" },
          { value: "business", label: "Self-Employed / Small Business", hint: "Shop, trade, or daily wage" },
        ],
        fullWidth: true,
        validationMessage: "Please select a primary income source.",
      },
      {
        id: "employerName",
        name: "employerName",
        step: 3,
        type: "text",
        label: "Employer / Organization Name",
        placeholder: "e.g. Brahmaputra Logistics Pvt. Ltd. (Sample)",
        description: "Required when Salaried Employment is selected.",
        required: true,
        maxLength: 120,
        condition: { field: "incomeSource", equals: "salaried" },
        validationMessage: "Please enter the employer or organization name.",
      },
      {
        id: "monthlyGrossSalary",
        name: "monthlyGrossSalary",
        step: 3,
        type: "number",
        label: "Approximate Monthly Gross Salary (INR)",
        placeholder: "e.g. 15000",
        required: true,
        min: 0,
        condition: { field: "incomeSource", equals: "salaried" },
        validationMessage: "Please enter the monthly gross salary.",
      },
      {
        id: "agriculturalVillage",
        name: "agriculturalVillage",
        step: 3,
        type: "text",
        label: "Revenue Village / Mouza Name",
        placeholder: "e.g. Sample Mouza North",
        description: "Required for agriculture-based income declaration.",
        required: true,
        maxLength: 100,
        condition: { field: "incomeSource", equals: "agriculture" },
        validationMessage: "Please enter the revenue village or mouza name.",
      },
      {
        id: "landHoldingBigha",
        name: "landHoldingBigha",
        step: 3,
        type: "number",
        label: "Cultivable Land Area (Bigha)",
        placeholder: "e.g. 4",
        required: false,
        min: 0,
        max: 500,
        condition: { field: "incomeSource", equals: "agriculture" },
      },
      {
        id: "businessTradeName",
        name: "businessTradeName",
        step: 3,
        type: "text",
        label: "Trade / Enterprise Name",
        placeholder: "e.g. Example General Store",
        required: true,
        maxLength: 120,
        condition: { field: "incomeSource", equals: "business" },
        validationMessage: "Please enter your trade or enterprise name.",
      },
      {
        id: "certificatePurpose",
        name: "certificatePurpose",
        step: 3,
        type: "select",
        label: "Purpose of Certificate",
        required: true,
        defaultValue: "scholarship",
        options: [
          { value: "scholarship", label: "Educational Scholarship / Admission" },
          { value: "welfare", label: "State / Central Welfare Scheme" },
          { value: "bank_loan", label: "Bank / Financial Assistance" },
          { value: "other", label: "Other Purpose (Specify)" },
        ],
        validationMessage: "Please choose the purpose of the certificate.",
      },
      {
        id: "otherPurposeText",
        name: "otherPurposeText",
        step: 3,
        type: "text",
        label: "Specify Other Purpose",
        placeholder: "Describe briefly",
        required: true,
        maxLength: 120,
        condition: { field: "certificatePurpose", equals: "other" },
        validationMessage: "Please specify the purpose.",
      },
      {
        id: "optionalAddons",
        name: "optionalAddons",
        step: 3,
        type: "checkbox",
        label: "Optional Store Assistance Add-ons (Illustrative)",
        description: "Selecting optional add-ons updates the illustrative pricing summary card.",
        options: [
          { value: "printed_copy", label: "Printed & Laminated Delivery Copy (+₹40.00)", feeAdjustment: 40 },
          { value: "priority_precheck", label: "Desk Document Pre-Verification (+₹20.00)", feeAdjustment: 20 },
        ],
        fullWidth: true,
      },
      {
        id: "supportingSampleFile",
        name: "supportingSampleFile",
        step: 3,
        type: "file",
        label: "Quick Reference Slip (Optional Preview)",
        description: "Demonstrates an inline file input component. Files stay local and are never uploaded.",
        accept: ".pdf,.jpg,.jpeg,.png",
        fullWidth: true,
      },
      {
        id: "applicantRemarks",
        name: "applicantRemarks",
        step: 3,
        type: "textarea",
        label: "Additional Notes for User Store Desk",
        placeholder: "Optional delivery preference or checklist question (avoid sensitive IDs).",
        maxLength: 300,
        fullWidth: true,
      },
      {
        id: "consentAccuracy",
        name: "consentAccuracy",
        step: 3,
        type: "consent",
        label: "I confirm the synthetic preview details entered above are for interface review only and contain no sensitive personal documents.",
        required: true,
        fullWidth: true,
        validationMessage: "Please acknowledge the preview accuracy consent box.",
      },
    ],
    documents: [
      {
        id: "doc-identity",
        title: "Applicant Identity Document",
        description: "Front & back copy for local desk verification preview.",
        allowedFormats: "PDF, JPG, PNG",
        maxSizeLabel: "Max 2 MB",
        required: true,
        defaultVerificationStatus: "VERIFIED",
        verificationNote: "Synthetic metadata preview: readable front & back ID copy.",
        syntheticSampleFile: {
          name: "sample_applicant_id_preview.pdf",
          sizeLabel: "420 KB",
          mimeLabel: "PDF Document (Synthetic)",
          previewSummary: "2-page synthetic identity copy preview (masked holder reference).",
        },
      },
      {
        id: "doc-residence",
        title: "Residence / Address Proof",
        description: "Electricity bill, passbook page, or local ward certificate.",
        allowedFormats: "PDF, JPG, PNG",
        maxSizeLabel: "Max 2 MB",
        required: true,
        defaultVerificationStatus: "PENDING_VERIFICATION",
        verificationNote: "Awaiting User Store operator verification (Stage 16F queue).",
        syntheticSampleFile: {
          name: "sample_address_bill_preview.jpg",
          sizeLabel: "315 KB",
          mimeLabel: "JPEG Image (Synthetic)",
          previewSummary: "Single-page synthetic utility bill scan preview (1200×1600 px).",
        },
      },
      {
        id: "doc-salary-slip",
        title: "Latest Salary Slip / Employer Income Letter",
        description: "Shown conditionally because 'Salaried Employment' is selected.",
        allowedFormats: "PDF, JPG, PNG",
        maxSizeLabel: "Max 2 MB",
        required: true,
        condition: { field: "incomeSource", equals: "salaried" },
        defaultVerificationStatus: "REPLACEMENT_REQUESTED",
        verificationNote: "Synthetic operator note: cropped date header detected; please upload full-page scan.",
        syntheticSampleFile: {
          name: "sample_salary_slip_preview.pdf",
          sizeLabel: "210 KB",
          mimeLabel: "PDF Document (Synthetic)",
          previewSummary: "1-page synthetic monthly payroll statement preview.",
        },
      },
      {
        id: "doc-land-record",
        title: "Agricultural Land Holding Extract",
        description: "Shown conditionally because 'Agriculture & Allied' is selected.",
        allowedFormats: "PDF, JPG, PNG",
        maxSizeLabel: "Max 3 MB",
        required: true,
        condition: { field: "incomeSource", equals: "agriculture" },
      },
      {
        id: "doc-bpl-card",
        title: "BPL / Priority Household Card",
        description: "Shown conditionally for BPL category concession preview.",
        allowedFormats: "PDF, JPG, PNG",
        maxSizeLabel: "Max 2 MB",
        required: true,
        condition: { field: "applicantCategory", equals: "bpl" },
      },
      {
        id: "doc-student-bonafide",
        title: "Institution Bonafide / Scholarship Form",
        description: "Shown conditionally when Student category or Scholarship purpose is selected.",
        allowedFormats: "PDF, JPG, PNG",
        maxSizeLabel: "Max 2 MB",
        required: false,
        condition: { field: "applicantCategory", equals: "student" },
        defaultVerificationStatus: "PENDING_VERIFICATION",
        syntheticSampleFile: {
          name: "sample_student_bonafide_preview.pdf",
          sizeLabel: "190 KB",
          mimeLabel: "PDF Document (Synthetic)",
          previewSummary: "Synthetic institutional bonafide letter sample.",
        },
      },
    ],
    supportPhone: "+91 80992 99492",
    supportWhatsappMessage:
      "Hello User Store, I have a question regarding the Income Certificate application checklist.",
    syntheticPreset: {
      applicantFullName: "Aarav Sharma (Preview)",
      applicantEmail: "aarav.preview@example.invalid",
      applicantMobile: "9876543210",
      applicantDob: "2001-05-14",
      applicantCategory: "student",
      "applicantAddress.line1": "House 14, Ward 3, Station Road",
      "applicantAddress.village": "Nagaon Town",
      "applicantAddress.district": "Nagaon",
      "applicantAddress.state": "Assam",
      "applicantAddress.pinCode": "782001",
      annualFamilyIncome: "145000",
      incomeSource: "salaried",
      employerName: "Brahmaputra Logistics (Sample)",
      monthlyGrossSalary: "12000",
      certificatePurpose: "scholarship",
      optionalAddons: ["printed_copy"],
      consentAccuracy: true,
    },
  },
  {
    slug: "pan-application-hybrid-preview",
    applicationReferencePreview: "US-APP-2026-1043",
    name: "New PAN Card (Form 49A) Assistance",
    shortTitle: "New PAN Card",
    categoryName: "PAN, Voter & ID Cards",
    iconKey: "pan_card",
    processingMode: "HYBRID",
    estimatedProcessingTime: "10–18 working days (illustrative dispatch timeline)",
    description:
      "Demonstrates a Hybrid digital intake + store review application workflow with delivery preference switching and conditional dispatch notes.",
    customerInstructions: [
      "Verify that the printed card name matches your identity proof spelling exactly.",
      "Physical PVC card + e-PAN requires a valid courier landmark for dispatch.",
    ],
    serviceNotes: [
      "Hybrid processing combines structured digital intake with local document review.",
      "No real Protean / UTIITSL submission takes place in this preview.",
    ],
    eligibilityHighlights: [
      "First-time individual applicant (Form 49A preview)",
      "Choice of digital e-PAN or physical laminated card dispatch",
    ],
    pricing: {
      governmentFee: 107,
      governmentFeePaise: 10700,
      governmentFeeNote: "Illustrative portal processing placeholder",
      assistanceFee: 90,
      assistanceFeePaise: 9000,
      taxPaise: 0,
      taxLabel: "Applicable Taxes (When Configured)",
      taxNote: "No tax rate invented in preview mode.",
      optionalCharges: [
        {
          id: "photo-scan-kit",
          label: "Passport Photo Resize & Signature Scan",
          amount: 30,
          amountPaise: 3000,
          linkedOptionField: "panAddons",
          linkedOptionValue: "photo_resize",
        },
      ],
      discounts: [],
      disclaimer:
        "Illustrative preview pricing only. Production prices are stored in PostgreSQL and verified server-side.",
    },
    fields: [
      ...COMMON_APPLICANT_FIELDS,
      {
        id: "panDetailsHeading",
        name: "panDetailsHeading",
        step: 3,
        type: "section_heading",
        label: "PAN Application Preferences",
        fullWidth: true,
      },
      {
        id: "nameToPrint",
        name: "nameToPrint",
        step: 3,
        type: "text",
        label: "Abbreviated Name to Print on Card",
        placeholder: "e.g. AARAV SHARMA",
        required: true,
        maxLength: 85,
        validationMessage: "Enter the name to print on the card.",
      },
      {
        id: "deliveryMode",
        name: "deliveryMode",
        step: 3,
        type: "radio",
        label: "Card Delivery Preference",
        required: true,
        defaultValue: "physical_and_epan",
        options: [
          { value: "physical_and_epan", label: "Physical PVC Card + e-PAN" },
          { value: "epan_only", label: "Digital e-PAN Only (No physical post)" },
        ],
        fullWidth: true,
      },
      {
        id: "dispatchLandmark",
        name: "dispatchLandmark",
        step: 3,
        type: "text",
        label: "Courier Delivery Landmark",
        placeholder: "Near Post Office / Market Chowk",
        required: true,
        condition: { field: "deliveryMode", equals: "physical_and_epan" },
        validationMessage: "Enter a landmark for physical card dispatch.",
      },
      {
        id: "panAddons",
        name: "panAddons",
        step: 3,
        type: "checkbox",
        label: "Optional Preparation Assistance",
        options: [
          { value: "photo_resize", label: "Passport Photo Resize & Signature Scan (+₹30.00)", feeAdjustment: 30 },
        ],
        fullWidth: true,
      },
      {
        id: "panConsent",
        name: "panConsent",
        step: 3,
        type: "consent",
        label: "I confirm this is a synthetic UI preview and no real PAN application is being submitted.",
        required: true,
        fullWidth: true,
        validationMessage: "Please confirm the preview notice.",
      },
    ],
    documents: [
      {
        id: "doc-pan-id",
        title: "Identity & Date-of-Birth Proof",
        description: "Sample document checklist item.",
        allowedFormats: "PDF, JPG, PNG",
        maxSizeLabel: "Max 2 MB",
        required: true,
        syntheticSampleFile: { name: "sample_dob_proof_preview.pdf", sizeLabel: "380 KB" },
      },
      {
        id: "doc-pan-photo",
        title: "Passport Photograph & Signature Sheet",
        description: "Required for physical card printing.",
        allowedFormats: "JPG, PNG",
        maxSizeLabel: "Max 1 MB",
        required: true,
        condition: { field: "deliveryMode", equals: "physical_and_epan" },
      },
    ],
    supportPhone: "+91 80992 99492",
    supportWhatsappMessage: "Hello User Store, I need help with the New PAN Card checklist.",
    syntheticPreset: {
      applicantFullName: "Priya Das (Preview)",
      applicantEmail: "priya.preview@example.invalid",
      applicantMobile: "9123456789",
      applicantDob: "1998-11-22",
      applicantCategory: "general",
      "applicantAddress.line1": "22 MG Road",
      "applicantAddress.village": "Tezpur",
      "applicantAddress.district": "Sonitpur",
      "applicantAddress.state": "Assam",
      "applicantAddress.pinCode": "784001",
      nameToPrint: "PRIYA DAS",
      deliveryMode: "physical_and_epan",
      dispatchLandmark: "Opposite Central Library",
      panAddons: ["photo_resize"],
      panConsent: true,
    },
  },
  {
    slug: "document-print-bundle-preview",
    applicationReferencePreview: "US-APP-2026-1044",
    name: "Document Print & Spiral Binding Bundle",
    shortTitle: "Print & Binding",
    categoryName: "Xerox & Printing",
    iconKey: "binding",
    processingMode: "AUTOMATIC_LOCAL",
    estimatedProcessingTime: "Same-day counter pickup (illustrative studio SLA)",
    description:
      "Demonstrates Instant Studio Processing (AUTOMATIC_LOCAL) with quantity inputs, print specifications, and conditional binding options.",
    customerInstructions: [
      "Check page count and finishing choice before confirming studio printing.",
      "Pickup notification is shown once local binding finishes ('Completed').",
    ],
    serviceNotes: [
      "Processed locally at User Store with zero government portal dependency.",
      "File selection here is strictly a UI preview; no document bytes leave the browser.",
    ],
    eligibilityHighlights: [
      "A4 / Legal / Glossy print sizing",
      "Optional thermal lamination or spiral binding",
    ],
    pricing: {
      governmentFee: 0,
      governmentFeePaise: 0,
      governmentFeeNote: "No statutory fee — direct store service",
      assistanceFee: 50,
      assistanceFeePaise: 5000,
      taxPaise: 0,
      taxLabel: "Applicable Taxes (When Configured)",
      taxNote: "No tax rate invented in preview mode.",
      optionalCharges: [
        {
          id: "spiral-bind-addon",
          label: "Spiral Binding & Clear Front Cover",
          amount: 35,
          amountPaise: 3500,
          linkedOptionField: "printFinish",
          linkedOptionValue: "spiral",
        },
      ],
      discounts: [],
      disclaimer: "Illustrative local service estimate only.",
    },
    fields: [
      ...COMMON_APPLICANT_FIELDS,
      {
        id: "printHeading",
        name: "printHeading",
        step: 3,
        type: "section_heading",
        label: "Print & Finishing Specifications",
        fullWidth: true,
      },
      {
        id: "copiesCount",
        name: "copiesCount",
        step: 3,
        type: "number",
        label: "Number of Copies",
        placeholder: "e.g. 2",
        required: true,
        min: 1,
        max: 100,
        defaultValue: "1",
        validationMessage: "Enter at least 1 copy.",
      },
      {
        id: "printFinish",
        name: "printFinish",
        step: 3,
        type: "radio",
        label: "Finishing Style",
        required: true,
        defaultValue: "spiral",
        options: [
          { value: "loose", label: "Standard Loose Sheets" },
          { value: "spiral", label: "Spiral Binding + Cover (+₹35.00)" },
        ],
        fullWidth: true,
      },
      {
        id: "printConsent",
        name: "printConsent",
        step: 3,
        type: "consent",
        label: "I understand this preview demonstrates local order capture only.",
        required: true,
        fullWidth: true,
        validationMessage: "Please accept the preview confirmation.",
      },
    ],
    documents: [
      {
        id: "doc-print-pdf",
        title: "Printable Document PDF (Preview Only)",
        description: "Demonstrates simulated upload progress and file size formatting.",
        allowedFormats: "PDF",
        maxSizeLabel: "Max 10 MB",
        required: true,
        syntheticSampleFile: { name: "sample_project_report_preview.pdf", sizeLabel: "1.4 MB" },
      },
    ],
    supportPhone: "+91 80992 99492",
    supportWhatsappMessage: "Hello User Store, I want to enquire about printing & spiral binding.",
    syntheticPreset: {
      applicantFullName: "Rohan Kalita (Preview)",
      applicantEmail: "rohan.preview@example.invalid",
      applicantMobile: "9864012345",
      applicantDob: "2003-08-09",
      applicantCategory: "student",
      "applicantAddress.line1": "12 College Hostel Road",
      "applicantAddress.village": "Guwahati",
      "applicantAddress.district": "Kamrup Metro",
      "applicantAddress.state": "Assam",
      "applicantAddress.pinCode": "781001",
      copiesCount: "2",
      printFinish: "spiral",
      printConsent: true,
    },
  },
  {
    slug: "rc-digital-status-preview",
    applicationReferencePreview: "US-APP-2026-1045",
    name: "Vehicle RC Digital Status Summary",
    shortTitle: "RC Digital Check",
    categoryName: "Driving Licence & RTO",
    iconKey: "vehicle_info",
    processingMode: "AUTOMATIC_API",
    estimatedProcessingTime: "Instant digital status summary (preview mode)",
    description:
      "Demonstrates the AUTOMATIC_API customer-facing presentation without integrating any live external API or exposing technical details.",
    customerInstructions: [
      "Keep your acknowledgement reference handy for status verification assistance.",
      "If DTO inspection is pending, our desk guides the next in-person step.",
    ],
    serviceNotes: [
      "Customer-facing copy describes instant digital status checking in plain language.",
      "No external Vahan/Parivahan API is connected in this preview.",
    ],
    eligibilityHighlights: [
      "Fast check of application acknowledgement progress",
      "Clear next-step guidance if DTO verification is pending",
    ],
    pricing: {
      governmentFee: 0,
      governmentFeePaise: 0,
      governmentFeeNote: "Status check carries no portal fee in this example",
      assistanceFee: 25,
      assistanceFeePaise: 2500,
      taxPaise: 0,
      taxLabel: "Applicable Taxes (When Configured)",
      taxNote: "No tax rate invented in preview mode.",
      optionalCharges: [],
      discounts: [],
      disclaimer: "Illustrative preview pricing only.",
    },
    fields: [
      ...COMMON_APPLICANT_FIELDS,
      {
        id: "rcHeading",
        name: "rcHeading",
        step: 3,
        type: "section_heading",
        label: "Vehicle Request Summary (Synthetic)",
        fullWidth: true,
      },
      {
        id: "vehicleClass",
        name: "vehicleClass",
        step: 3,
        type: "select",
        label: "Vehicle Category",
        required: true,
        defaultValue: "two_wheeler",
        options: [
          { value: "two_wheeler", label: "Two-Wheeler (MCWG)" },
          { value: "lmv", label: "Private Car / LMV" },
        ],
      },
      {
        id: "rcConsent",
        name: "rcConsent",
        step: 3,
        type: "consent",
        label: "I confirm no real vehicle registration data is being submitted in this preview.",
        required: true,
        fullWidth: true,
        validationMessage: "Please confirm the preview notice.",
      },
    ],
    documents: [
      {
        id: "doc-rc-receipt",
        title: "Acknowledgement Slip (Sample)",
        description: "Optional reference slip preview.",
        allowedFormats: "PDF, JPG, PNG",
        maxSizeLabel: "Max 2 MB",
        required: false,
      },
    ],
    supportPhone: "+91 80992 99492",
    supportWhatsappMessage: "Hello User Store, I need help tracking a vehicle RC application.",
    syntheticPreset: {
      applicantFullName: "Meera Bora (Preview)",
      applicantEmail: "meera.preview@example.invalid",
      applicantMobile: "9706123456",
      applicantDob: "1994-02-17",
      applicantCategory: "general",
      "applicantAddress.line1": "44 AT Road",
      "applicantAddress.village": "Jorhat",
      "applicantAddress.district": "Jorhat",
      "applicantAddress.state": "Assam",
      "applicantAddress.pinCode": "785001",
      vehicleClass: "two_wheeler",
      rcConsent: true,
    },
  },
  {
    slug: "aadhaar-biometric-disabled-preview",
    applicationReferencePreview: "US-APP-DISABLED",
    name: "Aadhaar Biometric Update",
    shortTitle: "Aadhaar Biometric",
    categoryName: "PAN, Voter & ID Cards",
    iconKey: "aadhaar",
    processingMode: "DISABLED",
    estimatedProcessingTime: "Not available for online application",
    description:
      "Demonstrates how a DISABLED service mode is communicated clearly and respectfully when mandatory in-person biometrics prevent online filing.",
    customerInstructions: [
      "Visit an authorized Aadhaar Seva Kendra in person with original identity proof.",
      "User Store can help verify your document checklist beforehand.",
    ],
    serviceNotes: [
      "User Store is not an authorized Aadhaar biometric enrolment centre.",
      "Online submission and payment controls remain disabled for this service type.",
    ],
    eligibilityHighlights: [
      "Must be completed in person at an authorized Aadhaar Seva Kendra",
      "User Store can still help with document checklist preparation or locating a centre",
    ],
    pricing: {
      governmentFee: 0,
      governmentFeePaise: 0,
      governmentFeeNote: "Official biometric fees apply directly at the authorized centre",
      assistanceFee: 0,
      assistanceFeePaise: 0,
      taxPaise: 0,
      taxLabel: "Applicable Taxes (When Configured)",
      taxNote: "Online payment disabled.",
      optionalCharges: [],
      discounts: [],
      disclaimer: "Online booking is disabled for this processing type.",
    },
    fields: [
      ...COMMON_APPLICANT_FIELDS,
      {
        id: "disabledNotice",
        name: "disabledNotice",
        step: 3,
        type: "info_message",
        label: "In-Person Requirement",
        description:
          "Because fingerprint and iris capture require an authorized biometric device, this form cannot be submitted online.",
        fullWidth: true,
      },
    ],
    documents: [],
    supportPhone: "+91 80992 99492",
    supportWhatsappMessage: "Hello User Store, please guide me on locating an Aadhaar Seva Kendra.",
    syntheticPreset: {},
  },
];

export function getSyntheticServiceBySlug(slug: string): SyntheticApplicationService | undefined {
  return SYNTHETIC_APPLICATION_SERVICES.find((s) => s.slug === slug);
}
