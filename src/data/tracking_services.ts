import {
  STORE_PRICING_FALLBACK,
  ServiceFaqItem,
  ServiceVerificationStatus,
} from "./csc_services.js";
import { OFFICIAL_PORTALS_REGISTRY } from "./official_portals.js";

export type TrackingSubCategoryCode =
  | "identity_tracking"
  | "rto_tracking"
  | "certificate_tracking"
  | "agriculture_tracking"
  | "welfare_tracking"
  | "user_store_assistance";

export interface TrackingProviderOption {
  id: string;
  label: string;
  authority: string;
  portalLabel: string;
  portalUrl: string;
  requiredInformation: string[];
  trackingInstructions: string[];
}

export interface TrackingStatusItem {
  label: string;
  badgeTone: "neutral" | "info" | "warning" | "success" | "danger";
  description: string;
}

export interface TrackingServiceDetail {
  id: number;
  slug: string;
  name: string;
  shortTitle: string;
  categoryCode: "tracking";
  categoryName: string;
  subCategory: TrackingSubCategoryCode;
  subCategoryLabel: string;
  iconKey: string;
  isExistingReference: boolean;
  existingServiceId?: number;
  canonicalRoute: string;
  isUserStoreDirectAssistance?: boolean;
  description: string;
  purpose: string;
  officialAuthority: string;
  officialPortalRef?: {
    label: string;
    url: string;
    authority: string;
  };
  secondaryPortal?: {
    label: string;
    url: string;
    authority: string;
  };
  trackingProviders?: TrackingProviderOption[];
  requiredInformationOnPortal: string[];
  requiredDocumentsSummary: string;
  preparationRequirements: string[];
  assistanceSteps: string[];
  commonStatuses: Array<{ label: string; description: string }>;
  charges: {
    officialFee: string;
    storeAssistanceCharge: string;
    notes?: string;
  };
  processingTime: string;
  processingNote?: string;
  safetyNotice: string;
  faqs: ServiceFaqItem[];
  relatedServiceSlugs: string[];
  searchKeywords: string;
  verificationStatus: ServiceVerificationStatus;
  clientConfirmationStatus: "confirmed" | "proposed_draft";
  sourceReferences: string[];
  lastVerifiedDate: string;
  is_active: boolean;
}

export interface TrackingSubCategoryOption {
  code: "" | TrackingSubCategoryCode;
  label: string;
  selectorLabel: string;
}

export const TRACKING_SAFETY_NOTICE =
  "Enter your application number, identity details and OTP only on the official government portal. User Store does not collect sensitive tracking information through this website.";

export const TRACKING_UNAVAILABLE_PORTAL_MESSAGE =
  "Official tracking portal currently unavailable or under verification. Contact User Store for assistance.";

export const TRACKING_SUB_CATEGORIES: TrackingSubCategoryOption[] = [
  { code: "", label: "All Tracking Services", selectorLabel: "All Categories" },
  {
    code: "identity_tracking",
    label: "Identity Card Tracking",
    selectorLabel: "Identity Cards",
  },
  {
    code: "rto_tracking",
    label: "Driving Licence & Vehicle Tracking",
    selectorLabel: "Driving Licence & Vehicles",
  },
  {
    code: "certificate_tracking",
    label: "Government Certificate Tracking",
    selectorLabel: "Government Certificates",
  },
  {
    code: "agriculture_tracking",
    label: "Agriculture & Farmer Tracking",
    selectorLabel: "Agriculture & Farmer Schemes",
  },
  {
    code: "welfare_tracking",
    label: "Banking & Welfare Tracking",
    selectorLabel: "Banking & Welfare Schemes",
  },
  {
    code: "user_store_assistance",
    label: "User Store Application Assistance",
    selectorLabel: "User Store Application Assistance",
  },
];

export const APPLICATION_STATUS_GUIDE: TrackingStatusItem[] = [
  {
    label: "Submitted",
    badgeTone: "neutral",
    description:
      "The online form and uploaded documents have been successfully registered on the official portal and assigned a reference number.",
  },
  {
    label: "Pending",
    badgeTone: "neutral",
    description:
      "Your file is queued for initial clerk, officer, or nodal verification and has not yet moved to active review.",
  },
  {
    label: "Under Verification",
    badgeTone: "info",
    description:
      "Concerned departmental officials, DTO counters, or field officers are reviewing your identity, land, or supporting records.",
  },
  {
    label: "Processing",
    badgeTone: "info",
    description:
      "Verification checks are advancing through backend approval stages, database seeding, or smart card / certificate preparation.",
  },
  {
    label: "Additional Information Required",
    badgeTone: "warning",
    description:
      "The authority has marked a discrepancy or requested clearer documents, re-upload, or an in-person clarification before approval.",
  },
  {
    label: "Approved",
    badgeTone: "success",
    description:
      "The issuing authority has cleared your application. Digital downloads or card printing/dispatch typically follow shortly.",
  },
  {
    label: "Rejected",
    badgeTone: "danger",
    description:
      "The request was declined due to mismatch, incomplete records, or eligibility rules. Review the portal remark before reapplying.",
  },
  {
    label: "Completed",
    badgeTone: "success",
    description:
      "The certificate, card, payment, or service update has been finalized and delivered or made available for download.",
  },
];

export function isOfficialTrackingPortalVerified(portalUrl?: string): boolean {
  if (!portalUrl) return false;
  const record = OFFICIAL_PORTALS_REGISTRY.find((p) => p.url === portalUrl);
  if (!record) return false;
  return (
    record.verificationStatus === "VERIFIED_WORKING" ||
    record.verificationStatus === "VERIFIED_RESTRICTED"
  );
}

export function buildTrackingWhatsappMessage(applicationType: string): string {
  const cleanType = (applicationType || "Application Status Assistance").trim();
  return [
    "Hello User Store,",
    "",
    "I would like assistance tracking my application status.",
    "",
    `Application Type: ${cleanType}`,
    "",
    "Please let me know how I can check the status or what details are required when visiting User Store.",
    "",
    "Thank you.",
  ].join("\n");
}

export function buildUserStoreAppliedWhatsappMessage(): string {
  return [
    "Hello User Store,",
    "",
    "I applied for a service through User Store and would like to enquire about the current application status.",
    "",
    "Please let me know when I can visit or what acknowledgement receipt is needed.",
    "",
    "Thank you.",
  ].join("\n");
}

export const TRACKING_PAGE_FAQS: ServiceFaqItem[] = [
  {
    question: "Can I check my exact live application status directly on this website?",
    answer:
      "No. To protect your privacy and personal identity details, User Store never collects application numbers, PAN, Aadhaar, mobile numbers, or OTPs on this page. Select your application type to open the official government portal safely, or visit User Store for assisted lookup.",
  },
  {
    question: "Which PAN portal should I choose when checking my PAN card status?",
    answer:
      "Check the top of your acknowledgement receipt: 15-digit acknowledgement numbers starting with '88' or applied through Protean (formerly NSDL) are tracked on Protean eGov, while 9/10-digit coupon numbers applied through UTIITSL are tracked on UTIITSL.",
  },
  {
    question: "What if my application shows 'Additional Information Required' or 'Rejected'?",
    answer:
      "Print or note the official portal remark and bring your original documents and acknowledgement slip to User Store. Our staff can help explain the correction or re-upload procedure.",
  },
  {
    question: "How do I follow up on an application submitted at User Store?",
    answer:
      "Carry your original acknowledgement slip to User Store during store hours or message us on WhatsApp mentioning the service type (without sending OTPs or passwords).",
  },
];

export const trackingServicesList: TrackingServiceDetail[] = [
  // ==========================================
  // 1. IDENTITY CARD TRACKING (5)
  // ==========================================
  {
    id: 801,
    slug: "pan-application-status",
    name: "PAN Card Application Status",
    shortTitle: "PAN Application Status",
    categoryCode: "tracking",
    categoryName: "Application Tracking",
    subCategory: "identity_tracking",
    subCategoryLabel: "Identity Card Tracking",
    iconKey: "pan_card",
    isExistingReference: false,
    canonicalRoute: "/track/pan-application-status/",
    description:
      "Official portal guidance to track new Form 49A PAN card processing, NSDL/Protean vs UTIITSL verification, and Speed Post dispatch.",
    purpose:
      "Guides applicants to the exact authorized Protean eGov or UTIITSL PAN status portal based on their acknowledgement slip.",
    officialAuthority: "Income Tax Department / Protean eGov / UTIITSL",
    officialPortalRef: {
      label: "Protean PAN Status Track Portal",
      url: "https://tin.tin.proteantech.in/pantan/StatusTrack.html",
      authority: "Income Tax Department / Protean eGov",
    },
    secondaryPortal: {
      label: "UTIITSL PAN Status Tracker",
      url: "https://www.trackpan.utiitsl.com/PANONLINE/forms/TrackPan/trackApp",
      authority: "Income Tax Department / UTIITSL",
    },
    trackingProviders: [
      {
        id: "protean",
        label: "Protean eGov (formerly NSDL)",
        authority: "Income Tax Department / Protean eGov",
        portalLabel: "Open Protean PAN Status Track",
        portalUrl: "https://tin.tin.proteantech.in/pantan/StatusTrack.html",
        requiredInformation: [
          "15-digit Protean Acknowledgement Number (from Form 49A receipt)",
          "CAPTCHA verification on the official Protean page",
        ],
        trackingInstructions: [
          "Open the official Protean TIN PAN Status Track page.",
          "Select Application Type: 'PAN - New / Change Request'.",
          "Enter your 15-digit Acknowledgement Number and CAPTCHA directly on the official portal.",
          "Review allotment status, e-PAN email issuance, or India Post tracking consignment number.",
        ],
      },
      {
        id: "utiitsl",
        label: "UTIITSL PAN Services",
        authority: "Income Tax Department / UTIITSL",
        portalLabel: "Open UTIITSL PAN Tracker",
        portalUrl: "https://www.trackpan.utiitsl.com/PANONLINE/forms/TrackPan/trackApp",
        requiredInformation: [
          "UTIITSL Application / Coupon Number",
          "Date of Birth (for verification on the UTIITSL portal)",
        ],
        trackingInstructions: [
          "Open the official UTIITSL Track PAN Application page.",
          "Enter your Application / Coupon Number and Date of Birth directly on the UTIITSL portal.",
          "Check Income Tax verification stage and physical card dispatch update.",
        ],
      },
      {
        id: "incometax_epan",
        label: "Income Tax Instant e-PAN",
        authority: "Income Tax Department of India",
        portalLabel: "Open Income Tax Portal",
        portalUrl: "https://www.incometax.gov.in/",
        requiredInformation: [
          "12-digit Aadhaar Number (for Instant e-PAN requests only)",
          "Aadhaar-linked mobile OTP directly on incometax.gov.in",
        ],
        trackingInstructions: [
          "Visit the official Income Tax e-Filing portal and select 'Instant e-PAN'.",
          "Choose 'Check Status / Download PAN' and verify directly with UIDAI OTP on the portal.",
        ],
      },
    ],
    requiredInformationOnPortal: [
      "15-digit Protean Acknowledgement Number or UTIITSL Coupon Number",
      "Date of Birth (required on UTIITSL tracker)",
    ],
    requiredDocumentsSummary:
      "15-digit Acknowledgement Number (Protean) or Coupon Number + DOB (UTIITSL).",
    preparationRequirements: [
      "Original PAN application acknowledgement slip showing provider name",
      "Applicant Date of Birth (when using UTIITSL tracker)",
    ],
    assistanceSteps: [
      "Identify whether your PAN form was submitted via Protean (NSDL), UTIITSL, or Income Tax Instant e-PAN.",
      "Open the corresponding verified official PAN tracking portal directly.",
      "Enter your Acknowledgement or Coupon Number on the official site only (never on third-party forms).",
      "Check status updates such as NSDL/Income Tax clearance, e-PAN dispatch, or India Post tracking ID.",
      "Visit User Store if you need assistance interpreting a discrepancy or printing your e-PAN PDF.",
    ],
    commonStatuses: [
      {
        label: "Under Process at NSDL / UTIITSL",
        description:
          "Documents and Aadhaar demographics are currently being validated with Income Tax Department databases.",
      },
      {
        label: "PAN Allotted & Dispatched",
        description:
          "PAN number has been generated, e-PAN PDF sent to the registered email, and physical card dispatched via India Post.",
      },
      {
        label: "Objection / Pending Clarification",
        description:
          "Proof discrepancy detected (e.g., blurry photo, signature mismatch, or name mismatch) requiring document resubmission.",
      },
    ],
    charges: {
      officialFee: "₹0 official portal status check fee.",
      storeAssistanceCharge: STORE_PRICING_FALLBACK,
      notes: "Optional printing of e-PAN or acknowledgement status sheet is charged as per store print rates.",
    },
    processingTime: "Immediate lookup on official portal (new PAN allotment typically takes 7–15 working days).",
    officialPortalRefNote: undefined as never,
    safetyNotice: TRACKING_SAFETY_NOTICE,
    faqs: [
      {
        question: "How do I know whether my PAN was applied through Protean or UTIITSL?",
        answer:
          "Check the logo on your acknowledgement receipt: Protean receipts show a 15-digit numeric acknowledgement number, whereas UTIITSL receipts show an alphanumeric coupon number.",
      },
      {
        question: "Why does the Income Tax link show Instant e-PAN separately?",
        answer:
          "Instant e-PAN is issued paperlessly on incometax.gov.in using Aadhaar OTP, whereas physical card Form 49A applications are processed through Protean or UTIITSL.",
      },
    ],
    relatedServiceSlugs: [
      "pan-correction-status",
      "aadhaar-enrollment-status",
      "application-delay-assistance",
    ],
    searchKeywords:
      "pan card application status check track protean nsdl utiitsl acknowledgement number form 49a epan",
    verificationStatus: "verified",
    clientConfirmationStatus: "confirmed",
    sourceReferences: [
      "https://tin.tin.proteantech.in/pantan/StatusTrack.html",
      "https://www.trackpan.utiitsl.com/PANONLINE/forms/TrackPan/trackApp",
      "https://www.incometax.gov.in/",
    ],
    lastVerifiedDate: "2026-12-13",
    is_active: true,
  } as TrackingServiceDetail,
  {
    id: 802,
    slug: "pan-correction-status",
    name: "PAN Card Correction Status",
    shortTitle: "PAN Correction Status",
    categoryCode: "tracking",
    categoryName: "Application Tracking",
    subCategory: "identity_tracking",
    subCategoryLabel: "Identity Card Tracking",
    iconKey: "correction",
    isExistingReference: false,
    canonicalRoute: "/track/pan-correction-status/",
    description:
      "Official portal instructions to track PAN change request, name/DOB correction, and duplicate PAN reprint applications.",
    purpose:
      "Helps applicants verify whether their CSF PAN correction or reprint application has been verified and dispatched.",
    officialAuthority: "Income Tax Department / Protean eGov / UTIITSL",
    officialPortalRef: {
      label: "Protean PAN Correction Status Track",
      url: "https://tin.tin.proteantech.in/pantan/StatusTrack.html",
      authority: "Income Tax Department / Protean eGov",
    },
    secondaryPortal: {
      label: "UTIITSL PAN Correction Tracker",
      url: "https://www.trackpan.utiitsl.com/PANONLINE/forms/TrackPan/trackApp",
      authority: "Income Tax Department / UTIITSL",
    },
    trackingProviders: [
      {
        id: "protean",
        label: "Protean eGov (Change Request / CSF)",
        authority: "Income Tax Department / Protean eGov",
        portalLabel: "Open Protean PAN Status Track",
        portalUrl: "https://tin.tin.proteantech.in/pantan/StatusTrack.html",
        requiredInformation: [
          "15-digit Protean Change Request Acknowledgement Number",
          "CAPTCHA verification on the official portal",
        ],
        trackingInstructions: [
          "Open Protean PAN Status Track.",
          "Select 'PAN - New / Change Request' and enter your 15-digit acknowledgement number.",
          "Verify if the Income Tax Department has approved your updated name, father's name, DOB, or photo.",
        ],
      },
      {
        id: "utiitsl",
        label: "UTIITSL (PAN Correction / Reprint)",
        authority: "Income Tax Department / UTIITSL",
        portalLabel: "Open UTIITSL PAN Tracker",
        portalUrl: "https://www.trackpan.utiitsl.com/PANONLINE/forms/TrackPan/trackApp",
        requiredInformation: [
          "UTIITSL Application / Coupon Number or existing PAN Number",
          "Date of Birth on the UTIITSL tracker",
        ],
        trackingInstructions: [
          "Visit UTIITSL PAN Application Status Tracker.",
          "Enter your Coupon Number and Date of Birth to inspect update clearance and card dispatch.",
        ],
      },
    ],
    requiredInformationOnPortal: [
      "15-digit Acknowledgement Number (Protean) or UTIITSL Coupon Number",
      "Date of Birth / PAN Number (if checking via UTIITSL)",
    ],
    requiredDocumentsSummary: "PAN Correction / Reprint Acknowledgement Number and Date of Birth.",
    preparationRequirements: [
      "PAN CSF Correction or Reprint Acknowledgement Slip",
      "Registered mobile number or email for checking dispatched e-PAN",
    ],
    assistanceSteps: [
      "Select the provider (Protean or UTIITSL) listed on your PAN correction receipt.",
      "Open the verified official status tracker.",
      "Enter your acknowledgement/coupon number strictly on the government-authorized portal.",
      "If held under discrepancy ('Withheld for supporting proof'), bring your original ID proof to User Store for clarification assistance.",
    ],
    commonStatuses: [
      {
        label: "Under Verification at I.T.D.",
        description: "The requested change (name/DOB/signature/photo) is awaiting Income Tax Department clearance.",
      },
      {
        label: "Discrepancy Noted / Proof Pending",
        description: "Supporting documentary proof did not match the requested correction and requires a clarification letter.",
      },
      {
        label: "Updated Card Dispatched",
        description: "Correction approved; updated e-PAN is issued and physical card sent via Speed Post.",
      },
    ],
    charges: {
      officialFee: "₹0 official tracking fee.",
      storeAssistanceCharge: STORE_PRICING_FALLBACK,
    },
    processingTime: "Immediate lookup (correction processing typically takes 10–20 working days).",
    safetyNotice: TRACKING_SAFETY_NOTICE,
    faqs: [
      {
        question: "How long does PAN card correction take to reflect?",
        answer:
          "Income Tax Department verification for PAN corrections typically takes 10 to 20 working days once complete supporting proofs are submitted.",
      },
    ],
    relatedServiceSlugs: [
      "pan-application-status",
      "application-correction-assistance",
      "application-delay-assistance",
    ],
    searchKeywords:
      "pan correction status csf update status reprint tracking protean utiitsl",
    verificationStatus: "verified",
    clientConfirmationStatus: "confirmed",
    sourceReferences: [
      "https://tin.tin.proteantech.in/pantan/StatusTrack.html",
      "https://www.trackpan.utiitsl.com/PANONLINE/forms/TrackPan/trackApp",
    ],
    lastVerifiedDate: "2026-12-13",
    is_active: true,
  },
  {
    id: 803,
    slug: "aadhaar-enrollment-status",
    name: "Aadhaar Enrollment Status",
    shortTitle: "Aadhaar Enrollment Status",
    categoryCode: "tracking",
    categoryName: "Application Tracking",
    subCategory: "identity_tracking",
    subCategoryLabel: "Identity Card Tracking",
    iconKey: "aadhaar",
    isExistingReference: false,
    canonicalRoute: "/track/aadhaar-enrollment-status/",
    description:
      "Step-by-step guidance to check new Aadhaar enrolment status using your 28-digit Enrolment ID (EID) on the official UIDAI MyAadhaar portal.",
    purpose:
      "Helps residents verify whether a newly enrolled Aadhaar packet has completed UIDAI quality & biometric checks and is ready for e-Aadhaar download.",
    officialAuthority: "Unique Identification Authority of India (UIDAI)",
    officialPortalRef: {
      label: "MyAadhaar UIDAI Official Portal",
      url: "https://myaadhaar.uidai.gov.in/",
      authority: "Unique Identification Authority of India (UIDAI)",
    },
    secondaryPortal: {
      label: "UIDAI Main Portal",
      url: "https://uidai.gov.in/",
      authority: "Unique Identification Authority of India (UIDAI)",
    },
    requiredInformationOnPortal: [
      "28-digit Enrolment ID (14-digit Enrolment Number + 14-digit Date & Time stamp in YYYYMMDDHHMMSS format on the official portal)",
      "Security Captcha on MyAadhaar",
    ],
    requiredDocumentsSummary: "28-digit Enrolment ID (EID) printed on the Aadhaar enrolment slip.",
    preparationRequirements: [
      "Original Aadhaar Enrolment Acknowledgement Slip containing the 14-digit EID and date/time stamp",
    ],
    assistanceSteps: [
      "Locate the 14-digit Enrolment Number and exact date/time stamp at the top of your UIDAI acknowledgement slip.",
      "Open the official MyAadhaar portal (myaadhaar.uidai.gov.in).",
      "Choose 'Check Enrolment & Update Status' directly on the official UIDAI page.",
      "Enter the 28-digit EID and Captcha on the official portal only.",
      "Once marked 'Your Aadhaar has been generated', visit User Store if you need help downloading or printing your e-Aadhaar.",
    ],
    commonStatuses: [
      {
        label: "Request in Process / Under Validation",
        description: "The enrolment packet is undergoing UIDAI backend demographic and biometric deduplication checks.",
      },
      {
        label: "Aadhaar Generated",
        description: "Your 12-digit Aadhaar number has been generated and can be downloaded via OTP or retrieved at an Aadhaar centre.",
      },
      {
        label: "Rejected due to Quality / Duplicate",
        description: "Packet rejected due to existing duplicate Aadhaar or biometric/document mismatch; re-enrolment or update check needed.",
      },
    ],
    charges: {
      officialFee: "₹0 official UIDAI status check fee.",
      storeAssistanceCharge: STORE_PRICING_FALLBACK,
    },
    processingTime: "Immediate online lookup (enrolment generation typically takes 15–30 days).",
    processingNote: "User Store is not an Aadhaar enrolment centre and does not handle biometric updates.",
    safetyNotice: TRACKING_SAFETY_NOTICE,
    faqs: [
      {
        question: "How should I format the date and time when entering my 28-digit EID on UIDAI?",
        answer:
          "On the official MyAadhaar portal, enter the 14-digit enrolment number followed immediately by year, month, day, hour, minute, and second (YYYYMMDDHHMMSS).",
      },
    ],
    relatedServiceSlugs: [
      "aadhaar-update-status",
      "pan-application-status",
      "voter-id-application-status",
    ],
    searchKeywords:
      "aadhaar enrollment status enrolment eid 28 digit uidai myaadhaar check status",
    verificationStatus: "verified",
    clientConfirmationStatus: "confirmed",
    sourceReferences: ["https://myaadhaar.uidai.gov.in/", "https://uidai.gov.in/"],
    lastVerifiedDate: "2026-12-13",
    is_active: true,
  },
  {
    id: 310,
    slug: "aadhaar-update-status",
    name: "Aadhaar Update Status",
    shortTitle: "Aadhaar Update Status",
    categoryCode: "tracking",
    categoryName: "Application Tracking",
    subCategory: "identity_tracking",
    subCategoryLabel: "Identity Card Tracking",
    iconKey: "status",
    isExistingReference: true,
    existingServiceId: 310,
    canonicalRoute: "/services/id-cards/aadhaar-update-status/",
    description:
      "Assisted UIDAI MyAadhaar portal guidance to check Aadhaar demographic or address update status using URN or SRN.",
    purpose:
      "Tracks whether an Aadhaar address, mobile, or demographic update request has been verified and approved by UIDAI.",
    officialAuthority: "Unique Identification Authority of India (UIDAI)",
    officialPortalRef: {
      label: "MyAadhaar UIDAI Status Portal",
      url: "https://myaadhaar.uidai.gov.in/",
      authority: "Unique Identification Authority of India (UIDAI)",
    },
    requiredInformationOnPortal: ["Update Request Number (URN) / SRN or 28-digit EID", "Captcha"],
    requiredDocumentsSummary: "URN, SRN, or 28-digit EID slip.",
    preparationRequirements: ["Aadhaar Update Receipt (URN / SRN)"],
    assistanceSteps: [
      "Open MyAadhaar UIDAI portal and select 'Check Enrolment & Update Status'.",
      "Enter URN / SRN directly on the official UIDAI website.",
      "Review approval stage and download updated e-Aadhaar once approved.",
    ],
    commonStatuses: [
      { label: "Verification Stage", description: "UIDAI verifier is checking uploaded address/identity proofs." },
      { label: "Completed", description: "Update has been accepted and updated e-Aadhaar is ready." },
    ],
    charges: { officialFee: "₹0", storeAssistanceCharge: STORE_PRICING_FALLBACK },
    processingTime: "Immediate lookup (updates typically take 7–30 days).",
    safetyNotice: TRACKING_SAFETY_NOTICE,
    faqs: [],
    relatedServiceSlugs: ["aadhaar-enrollment-status", "pan-application-status"],
    searchKeywords: "aadhaar update status urn srn myaadhaar check",
    verificationStatus: "verified",
    clientConfirmationStatus: "confirmed",
    sourceReferences: ["https://myaadhaar.uidai.gov.in/"],
    lastVerifiedDate: "2026-12-13",
    is_active: true,
  },
  {
    id: 804,
    slug: "voter-id-application-status",
    name: "Voter ID Application Status",
    shortTitle: "Voter ID Status",
    categoryCode: "tracking",
    categoryName: "Application Tracking",
    subCategory: "identity_tracking",
    subCategoryLabel: "Identity Card Tracking",
    iconKey: "voter_id",
    isExistingReference: false,
    canonicalRoute: "/track/voter-id-application-status/",
    description:
      "Official Election Commission of India (ECI) Voters' Service Portal guidance to track Form 6 new registration and Form 8 correction status.",
    purpose:
      "Lets electors check BLO field verification, ERO acceptance, and EPIC generation progress on the official ECI portal.",
    officialAuthority: "Election Commission of India (ECI)",
    officialPortalRef: {
      label: "Voters' Service Portal (ECI)",
      url: "https://voters.eci.gov.in/",
      authority: "Election Commission of India (ECI)",
    },
    requiredInformationOnPortal: [
      "Form Reference ID (generated during Form 6 or Form 8 submission)",
      "State selection (Assam) and ECI portal account login / OTP",
    ],
    requiredDocumentsSummary: "Voter Portal Form Reference ID and registered mobile login.",
    preparationRequirements: [
      "Voter Registration / Correction Reference ID slip",
      "Mobile phone for ECI portal login OTP (entered on voters.eci.gov.in only)",
    ],
    assistanceSteps: [
      "Visit the official Election Commission Voters' Service Portal (voters.eci.gov.in).",
      "Sign in directly on the ECI portal and open 'Track Application Status'.",
      "Enter your Reference Number and select State (Assam).",
      "Inspect progress across Submitted, BLO Appointed, Field Verified, and Accepted / Rejected stages.",
      "Once accepted and EPIC number is assigned, visit User Store if you need help downloading or printing your e-EPIC.",
    ],
    commonStatuses: [
      {
        label: "BLO Appointed / Field Verified",
        description: "Booth Level Officer (BLO) has been assigned to verify residence and documents locally.",
      },
      {
        label: "Form Accepted & EPIC Generated",
        description: "Electoral Registration Officer (ERO) approved your application and generated your Voter EPIC number.",
      },
      {
        label: "Rejected",
        description: "Application declined due to duplicate entry or unverified address; check ERO remarks.",
      },
    ],
    charges: {
      officialFee: "₹0 official ECI tracking fee.",
      storeAssistanceCharge: STORE_PRICING_FALLBACK,
    },
    processingTime: "Immediate lookup (field verification typically takes 15–30 days).",
    safetyNotice: TRACKING_SAFETY_NOTICE,
    faqs: [
      {
        question: "Did NVSP replace or move to Voters' Service Portal?",
        answer:
          "Yes. Legacy NVSP tracking and Form 6/8 services have been consolidated into the official Election Commission Voters' Service Portal (voters.eci.gov.in).",
      },
    ],
    relatedServiceSlugs: [
      "pan-application-status",
      "aadhaar-enrollment-status",
      "application-status-enquiry",
    ],
    searchKeywords:
      "voter id application status epic form 6 form 8 track eci voters portal nvsp",
    verificationStatus: "verified",
    clientConfirmationStatus: "confirmed",
    sourceReferences: ["https://voters.eci.gov.in/"],
    lastVerifiedDate: "2026-12-13",
    is_active: true,
  },

  // ==========================================
  // 2. DRIVING LICENCE & VEHICLE TRACKING (6)
  // ==========================================
  {
    id: 805,
    slug: "learners-licence-application-status",
    name: "Learner's Licence Application Status",
    shortTitle: "Learner's Licence Status",
    categoryCode: "tracking",
    categoryName: "Application Tracking",
    subCategory: "rto_tracking",
    subCategoryLabel: "Driving Licence & Vehicle Tracking",
    iconKey: "learners",
    isExistingReference: false,
    canonicalRoute: "/track/learners-licence-application-status/",
    description:
      "Sarathi Parivahan portal guidance to check Learner's Licence (LL) document scrutiny, road-safety tutorial, and DTO approval status.",
    purpose:
      "Helps LL applicants track pending document uploads, fee verification, and LL approval stages on MoRTH Sarathi.",
    officialAuthority: "Ministry of Road Transport & Highways (MoRTH)",
    officialPortalRef: {
      label: "Sarathi Parivahan Status Portal",
      url: "https://sarathi.parivahan.gov.in/",
      authority: "Ministry of Road Transport & Highways (MoRTH)",
    },
    secondaryPortal: {
      label: "Parivahan Sewa Main Portal",
      url: "https://parivahan.gov.in/",
      authority: "MoRTH",
    },
    requiredInformationOnPortal: [
      "Sarathi Application Number",
      "Applicant Date of Birth and Security Captcha on Sarathi",
    ],
    requiredDocumentsSummary: "Sarathi Application Number and Date of Birth.",
    preparationRequirements: [
      "Sarathi Application Acknowledgement Slip (with Application Number)",
    ],
    assistanceSteps: [
      "Open the official Sarathi Parivahan portal (sarathi.parivahan.gov.in) and select State: Assam.",
      "Click 'Application Status' from the top navigation menu.",
      "Enter your Application Number and Date of Birth directly on the Sarathi portal.",
      "Review whether document upload, fee payment, e-KYC, or online LL test steps remain pending.",
    ],
    commonStatuses: [
      {
        label: "Pending for Scrutiny",
        description: "Assam DTO / Sarathi backend is verifying your uploaded age proof, address proof, and Form 1 declaration.",
      },
      {
        label: "LL Test Completed / Approved",
        description: "Online LL test cleared and Form 3 Learner's Licence approved for download.",
      },
    ],
    charges: {
      officialFee: "₹0 official status lookup fee.",
      storeAssistanceCharge: STORE_PRICING_FALLBACK,
    },
    processingTime: "Immediate lookup on Sarathi Parivahan.",
    safetyNotice: TRACKING_SAFETY_NOTICE,
    faqs: [
      {
        question: "What if my LL application shows 'Document Re-upload Required'?",
        answer:
          "Visit User Store with clear original documents so we can help re-scan and upload properly sized legible copies to Sarathi.",
      },
    ],
    relatedServiceSlugs: [
      "driving-licence-application-status",
      "driving-licence-renewal-status",
      "application-correction-assistance",
    ],
    searchKeywords:
      "learners licence application status ll status sarathi parivahan assam dto",
    verificationStatus: "verified",
    clientConfirmationStatus: "confirmed",
    sourceReferences: ["https://sarathi.parivahan.gov.in/", "https://parivahan.gov.in/"],
    lastVerifiedDate: "2026-12-13",
    is_active: true,
  },
  {
    id: 806,
    slug: "driving-licence-application-status",
    name: "Driving Licence Application Status",
    shortTitle: "DL Application Status",
    categoryCode: "tracking",
    categoryName: "Application Tracking",
    subCategory: "rto_tracking",
    subCategoryLabel: "Driving Licence & Vehicle Tracking",
    iconKey: "driving_licence",
    isExistingReference: false,
    canonicalRoute: "/track/driving-licence-application-status/",
    description:
      "Official Sarathi Parivahan instructions to track permanent Driving Licence test results, DTO approval, and Smart Card printing/dispatch.",
    purpose:
      "Enables DL applicants to monitor every stage from driving track test result entry to Smart Card dispatch.",
    officialAuthority: "Ministry of Road Transport & Highways (MoRTH)",
    officialPortalRef: {
      label: "Sarathi Parivahan Status Portal",
      url: "https://sarathi.parivahan.gov.in/",
      authority: "Ministry of Road Transport & Highways (MoRTH)",
    },
    secondaryPortal: {
      label: "Parivahan Sewa Portal",
      url: "https://parivahan.gov.in/",
      authority: "MoRTH",
    },
    requiredInformationOnPortal: [
      "Sarathi DL Application Number",
      "Date of Birth on the official Sarathi portal",
    ],
    requiredDocumentsSummary: "Sarathi DL Application Number and Applicant Date of Birth.",
    preparationRequirements: [
      "Sarathi DL Application Slip / Fee Receipt",
    ],
    assistanceSteps: [
      "Open Sarathi Parivahan (sarathi.parivahan.gov.in) and select State: Assam.",
      "Click 'Application Status' and submit Application Number + DOB directly on Sarathi.",
      "Check status stages: Scrutiny, Biometrics, Driving Test Result, Approval of DL, and Smart Card Print / Dispatch.",
      "Note your Speed Post consignment number if card dispatch is already recorded.",
    ],
    commonStatuses: [
      {
        label: "Pending at DL Approval",
        description: "Track driving test passed; awaiting Licensing Authority final approval sign-off.",
      },
      {
        label: "Smart Card Printed / Dispatched",
        description: "DL issued and Smart Card handed over for Speed Post delivery.",
      },
    ],
    charges: {
      officialFee: "₹0 official status lookup fee.",
      storeAssistanceCharge: STORE_PRICING_FALLBACK,
    },
    processingTime: "Immediate online lookup (Smart Card dispatch generally takes 10–25 working days).",
    safetyNotice: TRACKING_SAFETY_NOTICE,
    faqs: [
      {
        question: "Can I use my digital DL in DigiLocker before receiving the Smart Card?",
        answer:
          "Yes. As soon as Sarathi marks your DL as Approved and generates the DL number, you can fetch your valid digital DL in DigiLocker or mParivahan.",
      },
    ],
    relatedServiceSlugs: [
      "learners-licence-application-status",
      "driving-licence-renewal-status",
      "vehicle-rc-information",
    ],
    searchKeywords:
      "driving licence application status dl status smart card dispatch sarathi parivahan",
    verificationStatus: "verified",
    clientConfirmationStatus: "confirmed",
    sourceReferences: ["https://sarathi.parivahan.gov.in/"],
    lastVerifiedDate: "2026-12-13",
    is_active: true,
  },
  {
    id: 807,
    slug: "driving-licence-renewal-status",
    name: "Driving Licence Renewal Status",
    shortTitle: "DL Renewal Status",
    categoryCode: "tracking",
    categoryName: "Application Tracking",
    subCategory: "rto_tracking",
    subCategoryLabel: "Driving Licence & Vehicle Tracking",
    iconKey: "renewal",
    isExistingReference: false,
    canonicalRoute: "/track/driving-licence-renewal-status/",
    description:
      "Official Sarathi Parivahan guidance to track expired Driving Licence renewal, Form 1A medical review, and updated card dispatch.",
    purpose:
      "Helps existing licence holders track whether their DL renewal request and Form 1A clearance have been approved by the Assam DTO.",
    officialAuthority: "Ministry of Road Transport & Highways (MoRTH)",
    officialPortalRef: {
      label: "Sarathi Parivahan Status Portal",
      url: "https://sarathi.parivahan.gov.in/",
      authority: "Ministry of Road Transport & Highways (MoRTH)",
    },
    secondaryPortal: {
      label: "Parivahan Sewa Portal",
      url: "https://parivahan.gov.in/",
      authority: "MoRTH",
    },
    requiredInformationOnPortal: [
      "Sarathi Renewal Application Number",
      "Date of Birth on the Sarathi portal",
    ],
    requiredDocumentsSummary: "Sarathi Renewal Application Number and Date of Birth.",
    preparationRequirements: [
      "Sarathi Renewal Fee Receipt / Application Reference Slip",
    ],
    assistanceSteps: [
      "Visit Sarathi Parivahan and choose Assam as your state.",
      "Open 'Application Status' and enter your Renewal Application Number + Date of Birth.",
      "Verify Form 1A medical acceptance, DTO scrutiny completion, and updated expiry validity.",
    ],
    commonStatuses: [
      {
        label: "Pending Medical / Document Scrutiny",
        description: "Assam DTO is reviewing Form 1A (for age 40+ or transport categories) and address proof.",
      },
      {
        label: "Renewed & Ready for Dispatch",
        description: "DL validity extended and smart card scheduled for printing and dispatch.",
      },
    ],
    charges: {
      officialFee: "₹0 official portal tracking fee.",
      storeAssistanceCharge: STORE_PRICING_FALLBACK,
    },
    processingTime: "Immediate lookup (DTO clearance typically takes 7–21 working days).",
    safetyNotice: TRACKING_SAFETY_NOTICE,
    faqs: [
      {
        question: "Why is my DL renewal delayed beyond 15 days?",
        answer:
          "Delays commonly happen if Form 1A medical certificate upload is unclear, previous licence backlog verification is pending, or smart card printing queues are high.",
      },
    ],
    relatedServiceSlugs: [
      "driving-licence-application-status",
      "application-delay-assistance",
      "vehicle-rc-information",
    ],
    searchKeywords:
      "driving licence renewal status dl renewal track sarathi form 1a dispatch",
    verificationStatus: "verified",
    clientConfirmationStatus: "confirmed",
    sourceReferences: ["https://sarathi.parivahan.gov.in/"],
    lastVerifiedDate: "2026-12-13",
    is_active: true,
  },
  {
    id: 210,
    slug: "vehicle-rc-information",
    name: "Vehicle Registration Certificate Status",
    shortTitle: "Vehicle RC Status",
    categoryCode: "tracking",
    categoryName: "Application Tracking",
    subCategory: "rto_tracking",
    subCategoryLabel: "Driving Licence & Vehicle Tracking",
    iconKey: "vehicle_info",
    isExistingReference: true,
    existingServiceId: 210,
    canonicalRoute: "/services/rto/vehicle-rc-information/",
    description:
      "Official Vahan Parivahan status check for Registration Certificate (RC) printing, Smart Card dispatch, duplicate RC, and vehicle validity records.",
    purpose:
      "Verifies live Vahan application stages for RC issuance, duplicate RC, and vehicle fitness/insurance status.",
    officialAuthority: "Ministry of Road Transport & Highways (MoRTH)",
    officialPortalRef: {
      label: "Vahan Parivahan Portal",
      url: "https://vahan.parivahan.gov.in/",
      authority: "MoRTH",
    },
    requiredInformationOnPortal: [
      "Vahan Application Number or Vehicle Registration Number",
      "Last 5 digits of Chassis / Engine number (for citizen RC verification)",
    ],
    requiredDocumentsSummary: "Vehicle registration or Vahan application number.",
    preparationRequirements: ["RC slip or Vahan payment receipt"],
    assistanceSteps: [
      "Visit Vahan Parivahan or Parivahan Sewa -> Know Your Application Status.",
      "Enter Application Number or Vehicle Registration Number directly on Vahan.",
      "Inspect DTO verification, Smart Card print queue, and dispatch remarks.",
    ],
    commonStatuses: [
      { label: "Pending at DTO Approval", description: "Awaiting registering authority approval." },
      { label: "RC Printed / Dispatched", description: "Smart Card RC printed and handed to Speed Post." },
    ],
    charges: { officialFee: "₹0", storeAssistanceCharge: STORE_PRICING_FALLBACK },
    processingTime: "Immediate lookup on Vahan.",
    safetyNotice: TRACKING_SAFETY_NOTICE,
    faqs: [],
    relatedServiceSlugs: [
      "vehicle-ownership-transfer-status",
      "vehicle-noc-status",
      "driving-licence-application-status",
    ],
    searchKeywords: "vehicle registration certificate rc status vahan parivahan smart card",
    verificationStatus: "verified",
    clientConfirmationStatus: "confirmed",
    sourceReferences: ["https://vahan.parivahan.gov.in/", "https://parivahan.gov.in/"],
    lastVerifiedDate: "2026-12-13",
    is_active: true,
  },
  {
    id: 808,
    slug: "vehicle-ownership-transfer-status",
    name: "Vehicle Ownership Transfer Status",
    shortTitle: "Ownership Transfer Status",
    categoryCode: "tracking",
    categoryName: "Application Tracking",
    subCategory: "rto_tracking",
    subCategoryLabel: "Driving Licence & Vehicle Tracking",
    iconKey: "transfer",
    isExistingReference: false,
    canonicalRoute: "/track/vehicle-ownership-transfer-status/",
    description:
      "Vahan Parivahan tracking instructions for Form 29 & Form 30 buyer-seller RC ownership transfer and hypothecation updates.",
    purpose:
      "Lets buyers and sellers confirm DTO approval, e-KYC consent completion, and new RC printing status on Vahan.",
    officialAuthority: "Ministry of Road Transport & Highways (MoRTH)",
    officialPortalRef: {
      label: "Vahan Parivahan Status Portal",
      url: "https://vahan.parivahan.gov.in/",
      authority: "Ministry of Road Transport & Highways (MoRTH)",
    },
    secondaryPortal: {
      label: "Parivahan Sewa Portal",
      url: "https://parivahan.gov.in/",
      authority: "MoRTH",
    },
    requiredInformationOnPortal: [
      "Vahan Application Number or Vehicle Registration Number",
      "State & Registering Assam DTO selection",
    ],
    requiredDocumentsSummary: "Vahan Transfer Application Number and Vehicle Registration Number.",
    preparationRequirements: [
      "Vahan Form 29/30 Submission / Fee Receipt",
    ],
    assistanceSteps: [
      "Open Vahan Citizen Services (vahan.parivahan.gov.in) -> Status -> Know Your Application Status.",
      "Select State: Assam and enter your Vahan Application Number or Vehicle Number directly on Vahan.",
      "Review pending seller/buyer e-KYC steps, physical counter verification, or final RC dispatch.",
    ],
    commonStatuses: [
      {
        label: "Pending Seller / Buyer Consent",
        description: "Waiting for OTP confirmation or physical signed Form 29/30 submission at the Assam DTO.",
      },
      {
        label: "Approved & Transferred",
        description: "New owner name updated in Vahan records and updated RC queued for dispatch.",
      },
    ],
    charges: {
      officialFee: "₹0 official Vahan status check fee.",
      storeAssistanceCharge: STORE_PRICING_FALLBACK,
    },
    processingTime: "Immediate lookup (DTO ownership transfer generally takes 15–30 working days).",
    safetyNotice: TRACKING_SAFETY_NOTICE,
    faqs: [
      {
        question: "Why is my RC ownership transfer stuck at 'Pending Verification'?",
        answer:
          "Transfers frequently pause if an e-challan is unpaid, insurance/PUC expired mid-process, or signed physical Form 29/30 documents have not been submitted at the DTO.",
      },
    ],
    relatedServiceSlugs: [
      "vehicle-rc-information",
      "vehicle-noc-status",
      "application-delay-assistance",
    ],
    searchKeywords:
      "vehicle ownership transfer status rc transfer form 29 form 30 vahan parivahan",
    verificationStatus: "verified",
    clientConfirmationStatus: "confirmed",
    sourceReferences: ["https://vahan.parivahan.gov.in/"],
    lastVerifiedDate: "2026-12-13",
    is_active: true,
  },
  {
    id: 809,
    slug: "vehicle-noc-status",
    name: "Vehicle NOC Application Status",
    shortTitle: "Vehicle NOC Status",
    categoryCode: "tracking",
    categoryName: "Application Tracking",
    subCategory: "rto_tracking",
    subCategoryLabel: "Driving Licence & Vehicle Tracking",
    iconKey: "noc",
    isExistingReference: false,
    canonicalRoute: "/track/vehicle-noc-status/",
    description:
      "Vahan Parivahan guidance to track inter-state Vehicle No Objection Certificate (Form 28) tax clearance and DTO issuance.",
    purpose:
      "Allows vehicle owners relocating outside their registering DTO to monitor NOC clearance and police/NCRB verification.",
    officialAuthority: "Ministry of Road Transport & Highways (MoRTH)",
    officialPortalRef: {
      label: "Vahan Parivahan Status Portal",
      url: "https://vahan.parivahan.gov.in/",
      authority: "Ministry of Road Transport & Highways (MoRTH)",
    },
    secondaryPortal: {
      label: "Assam Transport Department",
      url: "https://transport.assam.gov.in/",
      authority: "Government of Assam",
    },
    requiredInformationOnPortal: [
      "Vahan NOC Application Number or Vehicle Registration Number",
      "State & DTO office code on the Vahan portal",
    ],
    requiredDocumentsSummary: "Vahan NOC Application Number and Vehicle Registration Number.",
    preparationRequirements: [
      "Vahan Form 28 Application Receipt",
    ],
    assistanceSteps: [
      "Visit Vahan Parivahan -> Status -> Know Your Application Status.",
      "Enter your Application Number or Vehicle Registration Number directly on Vahan.",
      "Inspect tax clearance, NCRB check, and NOC Part-III approval status.",
    ],
    commonStatuses: [
      {
        label: "Pending NCRB / Tax Clearance",
        description: "Assam DTO is validating road tax dues, challans, and non-involvement clearances.",
      },
      {
        label: "NOC Issued",
        description: "Form 28 NOC approved for submission at the destination state RTO.",
      },
    ],
    charges: {
      officialFee: "₹0 official portal status lookup fee.",
      storeAssistanceCharge: STORE_PRICING_FALLBACK,
    },
    processingTime: "Immediate lookup (NOC issuance typically takes 7–21 working days).",
    safetyNotice: TRACKING_SAFETY_NOTICE,
    faqs: [
      {
        question: "What happens if an NOC is held due to unpaid tax or e-challan?",
        answer:
          "All pending Assam road tax or e-challans must be cleared before the DTO releases the Form 28 NOC.",
      },
    ],
    relatedServiceSlugs: [
      "vehicle-ownership-transfer-status",
      "vehicle-rc-information",
      "application-delay-assistance",
    ],
    searchKeywords:
      "vehicle noc application status form 28 clearance vahan parivahan rto",
    verificationStatus: "verified",
    clientConfirmationStatus: "confirmed",
    sourceReferences: ["https://vahan.parivahan.gov.in/"],
    lastVerifiedDate: "2026-12-13",
    is_active: true,
  },

  // ==========================================
  // 3. GOVERNMENT CERTIFICATE TRACKING (6)
  // ==========================================
  {
    id: 810,
    slug: "income-certificate-status",
    name: "Income Certificate Application Status",
    shortTitle: "Income Certificate Status",
    categoryCode: "tracking",
    categoryName: "Application Tracking",
    subCategory: "certificate_tracking",
    subCategoryLabel: "Government Certificate Tracking",
    iconKey: "income",
    isExistingReference: false,
    canonicalRoute: "/track/income-certificate-status/",
    description:
      "Assam Sewa Setu & e-District guidance to check Circle Officer verification status and download approved Income Certificates.",
    purpose:
      "Enables applicants for scholarships and welfare schemes to verify whether their Income Certificate has been signed and issued.",
    officialAuthority: "Government of Assam (Sewa Setu / ARTPS)",
    officialPortalRef: {
      label: "Assam Sewa Setu Portal",
      url: "https://sewasetu.assam.gov.in/",
      authority: "Government of Assam",
    },
    secondaryPortal: {
      label: "Assam e-District Portal",
      url: "https://edistrict.assam.gov.in/",
      authority: "Government of Assam",
    },
    trackingProviders: [
      {
        id: "sewasetu",
        label: "Assam Sewa Setu (ARTPS)",
        authority: "Government of Assam",
        portalLabel: "Open Assam Sewa Setu",
        portalUrl: "https://sewasetu.assam.gov.in/",
        requiredInformation: [
          "Sewa Setu Application Reference Number (RTPS-INC/...)",
          "Registered Mobile OTP if downloading the signed certificate",
        ],
        trackingInstructions: [
          "Open sewasetu.assam.gov.in and choose 'Track Application Status'.",
          "Enter your Application Reference Number directly on the official portal.",
          "Check Circle Officer / Lot Mandal remarks or download the digitally signed PDF once delivered.",
        ],
      },
      {
        id: "edistrict",
        label: "Assam e-District (Legacy / District Portal)",
        authority: "Government of Assam",
        portalLabel: "Open Assam e-District Portal",
        portalUrl: "https://edistrict.assam.gov.in/",
        requiredInformation: ["e-District Application Number"],
        trackingInstructions: [
          "Open edistrict.assam.gov.in and select 'Application Status'.",
          "Enter your e-District application reference to view approval progress.",
        ],
      },
    ],
    requiredInformationOnPortal: [
      "Sewa Setu or e-District Application Reference Number (from acknowledgement slip)",
    ],
    requiredDocumentsSummary: "Sewa Setu / e-District Application Reference Number slip.",
    preparationRequirements: [
      "Printed Sewa Setu or e-District Acknowledgement Slip",
    ],
    assistanceSteps: [
      "Locate the Application Reference Number on your Sewa Setu or e-District acknowledgement slip.",
      "Open the official Assam Sewa Setu tracking portal.",
      "Enter the Application Reference Number on the official portal only.",
      "If marked 'Delivered', visit User Store to download and print your QR-verified Income Certificate.",
    ],
    commonStatuses: [
      {
        label: "Under Process at Circle Office",
        description: "Application is being reviewed by the Revenue Circle / Lot Mandal or Gaon Pradhan verification stage.",
      },
      {
        label: "Query Raised / Resubmit Needed",
        description: "Officer requested clearer salary/income proof or family verification.",
      },
      {
        label: "Delivered / Issued",
        description: "Digitally signed Income Certificate is ready for download and printing.",
      },
    ],
    charges: {
      officialFee: "₹0 official portal status check fee.",
      storeAssistanceCharge: STORE_PRICING_FALLBACK,
    },
    processingTime: "Immediate online lookup (statutory ARTPS timeline is typically 7–15 working days).",
    safetyNotice: TRACKING_SAFETY_NOTICE,
    faqs: [
      {
        question: "Can I download my Income Certificate once Sewa Setu marks it as Delivered?",
        answer:
          "Yes. Once the status changes to Delivered, the digitally signed PDF with QR code can be downloaded from Sewa Setu or printed at User Store.",
      },
    ],
    relatedServiceSlugs: [
      "caste-certificate-status",
      "residence-certificate-status",
      "e-district-services",
    ],
    searchKeywords:
      "income certificate application status sewasetu assam edistrict rtps track",
    verificationStatus: "verified",
    clientConfirmationStatus: "confirmed",
    sourceReferences: ["https://sewasetu.assam.gov.in/", "https://edistrict.assam.gov.in/"],
    lastVerifiedDate: "2026-12-13",
    is_active: true,
  },
  {
    id: 811,
    slug: "caste-certificate-status",
    name: "Caste Certificate Application Status",
    shortTitle: "Caste Certificate Status",
    categoryCode: "tracking",
    categoryName: "Application Tracking",
    subCategory: "certificate_tracking",
    subCategoryLabel: "Government Certificate Tracking",
    iconKey: "caste",
    isExistingReference: false,
    canonicalRoute: "/track/caste-certificate-status/",
    description:
      "Assam Sewa Setu portal tracking guide for SC, ST, OBC, and MOBC Caste Certificate applications and digital certificate downloads.",
    purpose:
      "Helps students and job applicants track lineage verification and Issuing Officer approval for their Caste Certificate.",
    officialAuthority: "Government of Assam (Sewa Setu / ARTPS)",
    officialPortalRef: {
      label: "Assam Sewa Setu Portal",
      url: "https://sewasetu.assam.gov.in/",
      authority: "Government of Assam",
    },
    secondaryPortal: {
      label: "Assam e-District Portal",
      url: "https://edistrict.assam.gov.in/",
      authority: "Government of Assam",
    },
    requiredInformationOnPortal: [
      "Sewa Setu / e-District Caste Certificate Application Reference Number",
    ],
    requiredDocumentsSummary: "Sewa Setu / e-District Application Reference Number slip.",
    preparationRequirements: ["Application Acknowledgement Slip"],
    assistanceSteps: [
      "Visit sewasetu.assam.gov.in and open 'Track Application Status'.",
      "Enter your Application Reference Number directly on the official portal.",
      "Review status remarks or visit User Store if community lineage clarification is requested.",
    ],
    commonStatuses: [
      {
        label: "Pending Circle Officer / DC Review",
        description: "Application and parental lineage records are under administrative verification.",
      },
      {
        label: "Delivered / Certificate Issued",
        description: "Digitally signed Caste Certificate is approved and ready to print.",
      },
    ],
    charges: { officialFee: "₹0", storeAssistanceCharge: STORE_PRICING_FALLBACK },
    processingTime: "Immediate lookup (typically 7–15 working days for issuance).",
    safetyNotice: TRACKING_SAFETY_NOTICE,
    faqs: [
      {
        question: "What if my Caste Certificate shows 'Sent Back for Modification'?",
        answer:
          "Open the remark on Sewa Setu or visit User Store with your original lineage/community recommendation letter so missing documents can be attached.",
      },
    ],
    relatedServiceSlugs: [
      "income-certificate-status",
      "residence-certificate-status",
      "e-district-services",
    ],
    searchKeywords:
      "caste certificate application status sc st obc mobc sewasetu assam track",
    verificationStatus: "verified",
    clientConfirmationStatus: "confirmed",
    sourceReferences: ["https://sewasetu.assam.gov.in/"],
    lastVerifiedDate: "2026-12-13",
    is_active: true,
  },
  {
    id: 812,
    slug: "residence-certificate-status",
    name: "Residence Certificate Application Status",
    shortTitle: "Residence / PRC Status",
    categoryCode: "tracking",
    categoryName: "Application Tracking",
    subCategory: "certificate_tracking",
    subCategoryLabel: "Government Certificate Tracking",
    iconKey: "residence",
    isExistingReference: false,
    canonicalRoute: "/track/residence-certificate-status/",
    description:
      "Assam Sewa Setu tracking instructions for Permanent Residence Certificate (PRC) and Domicile verification stages.",
    purpose:
      "Helps applicants monitor local police verification, DC/Circle Officer scrutiny, and PRC certificate delivery.",
    officialAuthority: "Government of Assam (Sewa Setu / ARTPS)",
    officialPortalRef: {
      label: "Assam Sewa Setu Portal",
      url: "https://sewasetu.assam.gov.in/",
      authority: "Government of Assam",
    },
    secondaryPortal: {
      label: "Assam e-District Portal",
      url: "https://edistrict.assam.gov.in/",
      authority: "Government of Assam",
    },
    requiredInformationOnPortal: [
      "Sewa Setu PRC Application Reference Number",
    ],
    requiredDocumentsSummary: "Sewa Setu PRC Application Reference Number.",
    preparationRequirements: ["PRC Acknowledgement Slip"],
    assistanceSteps: [
      "Open sewasetu.assam.gov.in -> Track Application Status.",
      "Enter your PRC Application Reference Number directly on the official portal.",
      "Verify police inquiry / revenue circle progress and download when Delivered.",
    ],
    commonStatuses: [
      {
        label: "Forwarded for Police / Circle Inquiry",
        description: "Local police station and revenue officials are verifying continuous Assam residency proofs.",
      },
      {
        label: "Approved & Delivered",
        description: "PRC approved and signed certificate available for download.",
      },
    ],
    charges: { officialFee: "₹0", storeAssistanceCharge: STORE_PRICING_FALLBACK },
    processingTime: "Immediate lookup (PRC usually takes 15–30 working days).",
    safetyNotice: TRACKING_SAFETY_NOTICE,
    faqs: [
      {
        question: "Why does PRC take longer than an Income Certificate?",
        answer:
          "Permanent Residence Certificates require both local revenue circle checks and police station verification before DC approval.",
      },
    ],
    relatedServiceSlugs: [
      "income-certificate-status",
      "caste-certificate-status",
      "e-district-services",
    ],
    searchKeywords:
      "residence certificate application status prc domicile assam sewasetu track",
    verificationStatus: "verified",
    clientConfirmationStatus: "confirmed",
    sourceReferences: ["https://sewasetu.assam.gov.in/"],
    lastVerifiedDate: "2026-12-13",
    is_active: true,
  },
  {
    id: 813,
    slug: "birth-certificate-status",
    name: "Birth Certificate Application Status",
    shortTitle: "Birth Certificate Status",
    categoryCode: "tracking",
    categoryName: "Application Tracking",
    subCategory: "certificate_tracking",
    subCategoryLabel: "Government Certificate Tracking",
    iconKey: "certificate",
    isExistingReference: false,
    canonicalRoute: "/track/birth-certificate-status/",
    description:
      "Civil Registration System (CRS) and Assam Sewa Setu guidance to verify Birth Certificate registration and delayed-order progress.",
    purpose:
      "Guides parents and families to the official CRS or state portal to verify birth certificate registration status.",
    officialAuthority: "Office of the Registrar General, India (CRS) / Govt of Assam",
    officialPortalRef: {
      label: "Civil Registration System (CRS) Portal",
      url: "https://crsorgi.gov.in/",
      authority: "Office of the Registrar General & Census Commissioner, India",
    },
    secondaryPortal: {
      label: "Assam Sewa Setu Portal",
      url: "https://sewasetu.assam.gov.in/",
      authority: "Government of Assam",
    },
    trackingProviders: [
      {
        id: "assam_sewasetu",
        label: "Assam Sewa Setu (Delayed Birth)",
        authority: "Government of Assam (Sewa Setu)",
        portalLabel: "Open Assam Sewa Setu Portal",
        portalUrl: "https://sewasetu.assam.gov.in/",
        requiredInformation: [
          "Sewa Setu Application Reference Number",
          "Applicant Mobile / Login on Sewa Setu if checking full remarks",
        ],
        trackingInstructions: [
          "Open the official Assam Sewa Setu portal (sewasetu.assam.gov.in).",
          "Select 'Track Application Status' and enter your Sewa Setu Reference Number.",
          "Inspect Magistrate / Registrar verification stage and download certificate when delivered.",
        ],
      },
      {
        id: "crs_india",
        label: "CRS India (crsorgi.gov.in)",
        authority: "Office of the Registrar General & Census Commissioner, India",
        portalLabel: "Open CRS India Portal",
        portalUrl: "https://crsorgi.gov.in/",
        requiredInformation: [
          "CRS Registration Number",
          "Date of Birth & District/Registration Unit details",
        ],
        trackingInstructions: [
          "Open the official Civil Registration System portal (crsorgi.gov.in).",
          "Use Citizen Registration / Verification lookup directly on CRS.",
          "Visit User Store for clean digital printouts and lamination once issued.",
        ],
      },
    ],
    requiredInformationOnPortal: [
      "Birth Registration Number or Sewa Setu Delayed Birth Application Reference",
      "Date of Birth and District/Registration Unit details",
    ],
    requiredDocumentsSummary: "CRS Registration Number or Sewa Setu Application Reference.",
    preparationRequirements: [
      "Hospital birth report or Registrar/Sewa Setu acknowledgement slip",
    ],
    assistanceSteps: [
      "Confirm whether the application was submitted directly at a hospital/municipal CRS unit or as a delayed request via Sewa Setu.",
      "Open the official CRS portal (crsorgi.gov.in) or Assam Sewa Setu portal.",
      "Enter the Registration / Application Reference Number on the official site.",
      "Visit User Store if you need a colour printout or lamination once issued.",
    ],
    commonStatuses: [
      {
        label: "Pending Registrar / Magistrate Approval",
        description: "Delayed birth order or hospital verification is under review by the local Registrar.",
      },
      {
        label: "Registered & Available",
        description: "Birth entry finalized in CRS and QR-coded certificate ready for download.",
      },
    ],
    charges: { officialFee: "₹0", storeAssistanceCharge: STORE_PRICING_FALLBACK },
    processingTime: "Immediate online lookup.",
    safetyNotice: TRACKING_SAFETY_NOTICE,
    faqs: [
      {
        question: "Which portal tracks delayed birth certificate permissions in Assam?",
        answer:
          "Delayed registration orders applied online in Assam are tracked via Assam Sewa Setu, while issued certificates are verifiable on CRS.",
      },
    ],
    relatedServiceSlugs: [
      "death-certificate-status",
      "income-certificate-status",
      "e-district-services",
    ],
    searchKeywords:
      "birth certificate application status crs crsorgi sewasetu registrar track",
    verificationStatus: "verified",
    clientConfirmationStatus: "confirmed",
    sourceReferences: ["https://crsorgi.gov.in/", "https://sewasetu.assam.gov.in/"],
    lastVerifiedDate: "2026-12-13",
    is_active: true,
  },
  {
    id: 814,
    slug: "death-certificate-status",
    name: "Death Certificate Application Status",
    shortTitle: "Death Certificate Status",
    categoryCode: "tracking",
    categoryName: "Application Tracking",
    subCategory: "certificate_tracking",
    subCategoryLabel: "Government Certificate Tracking",
    iconKey: "certificate",
    isExistingReference: false,
    canonicalRoute: "/track/death-certificate-status/",
    description:
      "Official CRS and Assam Sewa Setu instructions to check Death Certificate registration, Form 4 verification, and digital issuance.",
    purpose:
      "Helps family members check civil registrar approval and certificate availability without extra trips.",
    officialAuthority: "Office of the Registrar General, India (CRS) / Govt of Assam",
    officialPortalRef: {
      label: "Civil Registration System (CRS) Portal",
      url: "https://crsorgi.gov.in/",
      authority: "Office of the Registrar General & Census Commissioner, India",
    },
    secondaryPortal: {
      label: "Assam Sewa Setu Portal",
      url: "https://sewasetu.assam.gov.in/",
      authority: "Government of Assam",
    },
    trackingProviders: [
      {
        id: "assam_sewasetu",
        label: "Assam Sewa Setu (Delayed Death)",
        authority: "Government of Assam (Sewa Setu)",
        portalLabel: "Open Assam Sewa Setu Portal",
        portalUrl: "https://sewasetu.assam.gov.in/",
        requiredInformation: [
          "Sewa Setu Application Reference Number",
          "Applicant Details on Official Sewa Setu Portal",
        ],
        trackingInstructions: [
          "Open the official Assam Sewa Setu portal (sewasetu.assam.gov.in).",
          "Select 'Track Application Status' and enter your Application Reference Number.",
          "Check Registrar approval and download signed digital certificate once approved.",
        ],
      },
      {
        id: "crs_india",
        label: "CRS India (crsorgi.gov.in)",
        authority: "Office of the Registrar General & Census Commissioner, India",
        portalLabel: "Open CRS India Portal",
        portalUrl: "https://crsorgi.gov.in/",
        requiredInformation: [
          "CRS Death Registration Number",
          "Date of Occurrence & Registration Unit",
        ],
        trackingInstructions: [
          "Open the official Civil Registration System portal (crsorgi.gov.in).",
          "Check death registration status or certificate QR verification on CRS.",
          "Visit User Store if you need certified printouts once ready.",
        ],
      },
    ],
    requiredInformationOnPortal: [
      "CRS Death Registration / Sewa Setu Reference Number",
      "Date of occurrence and registration unit details",
    ],
    requiredDocumentsSummary: "Death registration acknowledgement or Sewa Setu Reference Number.",
    preparationRequirements: [
      "Hospital/Registrar Death Acknowledgement Receipt",
    ],
    assistanceSteps: [
      "Open the official CRS portal (crsorgi.gov.in) or Assam Sewa Setu (if filed under delayed/state workflow).",
      "Enter your Reference Number directly on the official portal.",
      "Once approved, download or visit User Store for clean certified printouts.",
    ],
    commonStatuses: [
      {
        label: "Under Registrar Scrutiny",
        description: "Medical Form 4/4A or local authority endorsement is under verification.",
      },
      {
        label: "Issued & Verifiable",
        description: "Certificate digitally signed and available via QR/CRS verification.",
      },
    ],
    charges: { officialFee: "₹0", storeAssistanceCharge: STORE_PRICING_FALLBACK },
    processingTime: "Immediate online lookup.",
    safetyNotice: TRACKING_SAFETY_NOTICE,
    faqs: [
      {
        question: "What if I applied more than 21 days after the occurrence?",
        answer:
          "Late registrations require local magistrate/registrar approval and typically take longer than standard 21-day institutional entries.",
      },
    ],
    relatedServiceSlugs: [
      "birth-certificate-status",
      "pension-status-assistance",
      "e-district-services",
    ],
    searchKeywords:
      "death certificate application status crs crsorgi sewasetu track",
    verificationStatus: "verified",
    clientConfirmationStatus: "confirmed",
    sourceReferences: ["https://crsorgi.gov.in/", "https://sewasetu.assam.gov.in/"],
    lastVerifiedDate: "2026-12-13",
    is_active: true,
  },
  {
    id: 104,
    slug: "e-district-services",
    name: "Assam Sewa Setu Application Status",
    shortTitle: "Assam Sewa Setu Status",
    categoryCode: "tracking",
    categoryName: "Application Tracking",
    subCategory: "certificate_tracking",
    subCategoryLabel: "Government Certificate Tracking",
    iconKey: "edistrict",
    isExistingReference: true,
    existingServiceId: 104,
    canonicalRoute: "/services/csc/e-district-services/",
    description:
      "Unified tracking and certificate download assistance across Assam Sewa Setu (ARTPS) and Assam e-District portals.",
    purpose:
      "Checks status of all Assam state citizen services, next-of-kin certificates, and e-District submissions.",
    officialAuthority: "Government of Assam (ARTPS / e-District)",
    officialPortalRef: {
      label: "Assam Sewa Setu Portal",
      url: "https://sewasetu.assam.gov.in/",
      authority: "Government of Assam",
    },
    requiredInformationOnPortal: ["Sewa Setu / e-District Application Reference Number"],
    requiredDocumentsSummary: "Sewa Setu or e-District Application Reference Number.",
    preparationRequirements: ["Application Acknowledgement Slip"],
    assistanceSteps: [
      "Open Assam Sewa Setu (sewasetu.assam.gov.in) -> Track Application Status.",
      "Enter Application Reference Number directly on the official portal.",
      "Inspect verification remarks and print signed certificate upon approval.",
    ],
    commonStatuses: [
      { label: "Pending Officer Action", description: "Assigned to concerned Circle/District officer." },
      { label: "Delivered", description: "Signed certificate ready for download." },
    ],
    charges: { officialFee: "₹0", storeAssistanceCharge: STORE_PRICING_FALLBACK },
    processingTime: "Immediate online lookup.",
    safetyNotice: TRACKING_SAFETY_NOTICE,
    faqs: [],
    relatedServiceSlugs: [
      "income-certificate-status",
      "caste-certificate-status",
      "residence-certificate-status",
    ],
    searchKeywords:
      "assam sewa setu application status edistrict artps rtps track certificate",
    verificationStatus: "verified",
    clientConfirmationStatus: "confirmed",
    sourceReferences: ["https://sewasetu.assam.gov.in/", "https://edistrict.assam.gov.in/"],
    lastVerifiedDate: "2026-12-13",
    is_active: true,
  },

  // ==========================================
  // 4. AGRICULTURE & FARMER TRACKING (6)
  // ==========================================
  {
    id: 815,
    slug: "pm-kisan-registration-status",
    name: "PM-KISAN Registration Status",
    shortTitle: "PM-KISAN Registration Status",
    categoryCode: "tracking",
    categoryName: "Application Tracking",
    subCategory: "agriculture_tracking",
    subCategoryLabel: "Agriculture & Farmer Tracking",
    iconKey: "sprout",
    isExistingReference: false,
    canonicalRoute: "/track/pm-kisan-registration-status/",
    description:
      "Official PM-KISAN portal guidance to track newly submitted self-registered farmer verification and district nodal approval.",
    purpose:
      "Allows newly registered farmers to check whether their PM-KISAN enrollment has been cleared by the District/State Nodal Officer.",
    officialAuthority: "Ministry of Agriculture & Farmers Welfare, Government of India",
    officialPortalRef: {
      label: "PM-KISAN Samman Nidhi Portal",
      url: "https://pmkisan.gov.in/",
      authority: "Ministry of Agriculture & Farmers Welfare, GoI",
    },
    requiredInformationOnPortal: [
      "Aadhaar Number and Security Captcha on pmkisan.gov.in",
    ],
    requiredDocumentsSummary: "Farmer Aadhaar number and registration acknowledgement.",
    preparationRequirements: [
      "New Farmer Registration Acknowledgement Receipt",
    ],
    assistanceSteps: [
      "Open the official PM-KISAN portal (pmkisan.gov.in).",
      "Under 'Farmers Corner', click 'Status of Self Registered Farmer/ CSC Farmers'.",
      "Enter Aadhaar Number and Captcha directly on the official PM-KISAN website.",
      "Review status: Pending at Sub-District/Block, Pending at State Approval, Approved, or Rejected.",
    ],
    commonStatuses: [
      {
        label: "Pending for Approval at State/District Level",
        description: "Application submitted; District Agriculture Officer is verifying Jamabandi land records.",
      },
      {
        label: "Approved & Beneficiary ID Generated",
        description: "Registration accepted and farmer moved to active beneficiary roster.",
      },
    ],
    charges: { officialFee: "₹0", storeAssistanceCharge: STORE_PRICING_FALLBACK },
    processingTime: "Immediate lookup (district land verification typically takes 15–45 days).",
    safetyNotice: TRACKING_SAFETY_NOTICE,
    faqs: [
      {
        question: "What if my PM-KISAN registration was rejected for missing land records?",
        answer:
          "Ensure your updated Assam Jamabandi clearly lists your name and Dag/Patta numbers before submitting a corrected application.",
      },
    ],
    relatedServiceSlugs: [
      "pm-kisan-beneficiary-status",
      "pm-kisan-installment-status",
      "farmer-registration-status",
    ],
    searchKeywords:
      "pm kisan registration status self registered farmer csc approval pmkisan",
    verificationStatus: "verified",
    clientConfirmationStatus: "confirmed",
    sourceReferences: ["https://pmkisan.gov.in/"],
    lastVerifiedDate: "2026-12-13",
    is_active: true,
  },
  {
    id: 701,
    slug: "pm-kisan-beneficiary-status",
    name: "PM-KISAN Beneficiary Status",
    shortTitle: "PM-KISAN Beneficiary Status",
    categoryCode: "tracking",
    categoryName: "Application Tracking",
    subCategory: "agriculture_tracking",
    subCategoryLabel: "Agriculture & Farmer Tracking",
    iconKey: "kisan",
    isExistingReference: true,
    existingServiceId: 701,
    canonicalRoute: "/services/agriculture/pm-kisan-beneficiary-status/",
    description:
      "Check active PM-KISAN beneficiary eligibility, e-KYC completion, Land Seeding status, and Aadhaar NPCI bank mapping.",
    purpose:
      "Identifies whether e-KYC, land seeding, or bank account seeding is blocking PM-KISAN installments.",
    officialAuthority: "Ministry of Agriculture & Farmers Welfare, Government of India",
    officialPortalRef: {
      label: "PM-KISAN Samman Nidhi Portal",
      url: "https://pmkisan.gov.in/",
      authority: "Ministry of Agriculture & Farmers Welfare, GoI",
    },
    requiredInformationOnPortal: ["PM-KISAN Registration Number and Mobile OTP on pmkisan.gov.in"],
    requiredDocumentsSummary: "PM-KISAN Registration Number or registered mobile.",
    preparationRequirements: ["PM-KISAN Registration Number"],
    assistanceSteps: [
      "Open 'Know Your Status' on pmkisan.gov.in.",
      "Verify e-KYC, Land Seeding, and Aadhaar Bank Seeding flags.",
    ],
    commonStatuses: [
      { label: "Eligibility Verified (Yes/Yes/Yes)", description: "All 3 seeding criteria satisfied for upcoming installments." },
    ],
    charges: { officialFee: "₹0", storeAssistanceCharge: "₹30.00" },
    processingTime: "Instant lookup.",
    safetyNotice: TRACKING_SAFETY_NOTICE,
    faqs: [],
    relatedServiceSlugs: [
      "pm-kisan-registration-status",
      "pm-kisan-installment-status",
      "farmer-registration-status",
    ],
    searchKeywords: "pm kisan beneficiary status know your status ekyc land seeding",
    verificationStatus: "verified",
    clientConfirmationStatus: "confirmed",
    sourceReferences: ["https://pmkisan.gov.in/"],
    lastVerifiedDate: "2026-12-13",
    is_active: true,
  },
  {
    id: 705,
    slug: "pm-kisan-installment-status",
    name: "PM-KISAN Installment Status",
    shortTitle: "PM-KISAN Installment Status",
    categoryCode: "tracking",
    categoryName: "Application Tracking",
    subCategory: "agriculture_tracking",
    subCategoryLabel: "Agriculture & Farmer Tracking",
    iconKey: "status",
    isExistingReference: true,
    existingServiceId: 705,
    canonicalRoute: "/services/agriculture/pm-kisan-installment-status/",
    description:
      "Check PM-KISAN ₹2,000 installment FTO generation, PFMS clearance, bank credit date, and UTR details.",
    purpose:
      "Tracks installment release history and payment rejection messages.",
    officialAuthority: "Ministry of Agriculture & Farmers Welfare, Government of India",
    officialPortalRef: {
      label: "PM-KISAN Samman Nidhi Portal",
      url: "https://pmkisan.gov.in/",
      authority: "Ministry of Agriculture & Farmers Welfare, GoI",
    },
    requiredInformationOnPortal: ["PM-KISAN Registration Number & OTP on pmkisan.gov.in"],
    requiredDocumentsSummary: "PM-KISAN Registration Number.",
    preparationRequirements: ["PM-KISAN Registration Number"],
    assistanceSteps: [
      "Open 'Know Your Status' on pmkisan.gov.in and select the installment ledger.",
      "Verify FTO processed status and bank UTR credit date.",
    ],
    commonStatuses: [
      { label: "FTO Processed / Payment Done", description: "Funds sanctioned and credited via Aadhaar DBT." },
    ],
    charges: { officialFee: "₹0", storeAssistanceCharge: "₹30.00" },
    processingTime: "Instant lookup.",
    safetyNotice: TRACKING_SAFETY_NOTICE,
    faqs: [],
    relatedServiceSlugs: [
      "pm-kisan-beneficiary-status",
      "pm-kisan-registration-status",
    ],
    searchKeywords: "pm kisan installment status fto payment utr check",
    verificationStatus: "verified",
    clientConfirmationStatus: "confirmed",
    sourceReferences: ["https://pmkisan.gov.in/"],
    lastVerifiedDate: "2026-12-13",
    is_active: true,
  },
  {
    id: 712,
    slug: "farmer-registration-status",
    name: "Farmer ID Registration Status",
    shortTitle: "Farmer ID Status",
    categoryCode: "tracking",
    categoryName: "Application Tracking",
    subCategory: "agriculture_tracking",
    subCategoryLabel: "Agriculture & Farmer Tracking",
    iconKey: "kisan",
    isExistingReference: true,
    existingServiceId: 712,
    canonicalRoute: "/services/agriculture/farmer-registration-status/",
    description:
      "Track Assam state farmer database and AgriStack Farmer ID registration progress and field approval.",
    purpose:
      "Verifies VLEW / block agriculture verification and master farmer ID approval.",
    officialAuthority: "Directorate of Agriculture, Government of Assam",
    officialPortalRef: {
      label: "Directorate of Agriculture, Assam",
      url: "https://diragri.assam.gov.in/",
      authority: "Government of Assam",
    },
    requiredInformationOnPortal: ["Farmer Registration Acknowledgement / Aadhaar on official portal"],
    requiredDocumentsSummary: "Registration acknowledgement slip.",
    preparationRequirements: ["Farmer Registry Acknowledgement Slip"],
    assistanceSteps: [
      "Visit Directorate of Agriculture, Assam / AgriStack state workflow.",
      "Review field verification and master registry activation status.",
    ],
    commonStatuses: [
      { label: "Under Field Verification", description: "Pending ADO / VLEW inspection of cultivated landholding." },
    ],
    charges: { officialFee: "₹0", storeAssistanceCharge: "₹30.00" },
    processingTime: "Immediate lookup.",
    safetyNotice: TRACKING_SAFETY_NOTICE,
    faqs: [],
    relatedServiceSlugs: ["pm-kisan-registration-status", "crop-insurance-status"],
    searchKeywords: "farmer id registration status agristack diragri assam",
    verificationStatus: "verified",
    clientConfirmationStatus: "confirmed",
    sourceReferences: ["https://diragri.assam.gov.in/"],
    lastVerifiedDate: "2026-12-13",
    is_active: true,
  },
  {
    id: 707,
    slug: "crop-insurance-status",
    name: "Crop Insurance Application Status",
    shortTitle: "Crop Insurance Status",
    categoryCode: "tracking",
    categoryName: "Application Tracking",
    subCategory: "agriculture_tracking",
    subCategoryLabel: "Agriculture & Farmer Tracking",
    iconKey: "insurance",
    isExistingReference: true,
    existingServiceId: 707,
    canonicalRoute: "/services/agriculture/crop-insurance-status/",
    description:
      "Check PMFBY crop insurance policy acceptance, insured acreage, and insurer approval status.",
    purpose:
      "Verifies whether Kharif or Rabi crop insurance premium reconciliation and policy issuance are complete.",
    officialAuthority: "Ministry of Agriculture & Farmers Welfare / PMFBY",
    officialPortalRef: {
      label: "PMFBY Official Portal",
      url: "https://pmfby.gov.in/",
      authority: "Ministry of Agriculture & Farmers Welfare, GoI",
    },
    requiredInformationOnPortal: ["PMFBY Application Receipt Number on pmfby.gov.in"],
    requiredDocumentsSummary: "PMFBY Application Receipt Number.",
    preparationRequirements: ["PMFBY Policy / Application Slip"],
    assistanceSteps: [
      "Open pmfby.gov.in -> Application Status.",
      "Enter Application Receipt Number and Captcha directly on the official portal.",
    ],
    commonStatuses: [
      { label: "Approved / Policy Generated", description: "Insurance company confirmed coverage for the notified crop." },
    ],
    charges: { officialFee: "₹0", storeAssistanceCharge: "₹30.00" },
    processingTime: "Instant lookup.",
    safetyNotice: TRACKING_SAFETY_NOTICE,
    faqs: [],
    relatedServiceSlugs: ["crop-insurance-claim-status", "pm-kisan-beneficiary-status"],
    searchKeywords: "crop insurance application status pmfby fasal bima check",
    verificationStatus: "verified",
    clientConfirmationStatus: "confirmed",
    sourceReferences: ["https://pmfby.gov.in/"],
    lastVerifiedDate: "2026-12-13",
    is_active: true,
  },
  {
    id: 708,
    slug: "crop-insurance-claim-status",
    name: "Crop Insurance Claim Status",
    shortTitle: "Crop Insurance Claim Status",
    categoryCode: "tracking",
    categoryName: "Application Tracking",
    subCategory: "agriculture_tracking",
    subCategoryLabel: "Agriculture & Farmer Tracking",
    iconKey: "insurance",
    isExistingReference: true,
    existingServiceId: 708,
    canonicalRoute: "/services/agriculture/crop-insurance-claim-status/",
    description:
      "Track PMFBY crop loss compensation calculation, claim settlement approval, and DBT payout reference.",
    purpose:
      "Checks whether an insurance claim for localized calamity or CCE yield shortfall has been settled.",
    officialAuthority: "PMFBY & Empaneled Insurance Companies",
    officialPortalRef: {
      label: "PMFBY Official Portal",
      url: "https://pmfby.gov.in/",
      authority: "Ministry of Agriculture & Farmers Welfare, GoI",
    },
    requiredInformationOnPortal: ["Policy Number / Claim Reference Number on pmfby.gov.in"],
    requiredDocumentsSummary: "PMFBY Policy Number or Claim Intimation ID.",
    preparationRequirements: ["PMFBY Policy Certificate & Loss Intimation Slip"],
    assistanceSteps: [
      "Open pmfby.gov.in and verify loss intimation / claim settlement details.",
      "Check sanctioned payout percentage and bank credit reference.",
    ],
    commonStatuses: [
      { label: "Claim Settled via PFMS", description: "Compensation credited directly to the farmer's linked bank account." },
    ],
    charges: { officialFee: "₹0", storeAssistanceCharge: "₹30.00" },
    processingTime: "Instant lookup.",
    safetyNotice: TRACKING_SAFETY_NOTICE,
    faqs: [],
    relatedServiceSlugs: ["crop-insurance-status", "application-delay-assistance"],
    searchKeywords: "crop insurance claim status pmfby compensation settlement",
    verificationStatus: "verified",
    clientConfirmationStatus: "confirmed",
    sourceReferences: ["https://pmfby.gov.in/"],
    lastVerifiedDate: "2026-12-13",
    is_active: true,
  },

  // ==========================================
  // 5. BANKING & WELFARE TRACKING (4)
  // ==========================================
  {
    id: 620,
    slug: "pension-status-assistance",
    name: "Pension Application Status",
    shortTitle: "Pension Application Status",
    categoryCode: "tracking",
    categoryName: "Application Tracking",
    subCategory: "welfare_tracking",
    subCategoryLabel: "Banking & Welfare Tracking",
    iconKey: "pension",
    isExistingReference: true,
    existingServiceId: 620,
    canonicalRoute: "/services/banking-utility/pension-status-assistance/",
    description:
      "Track Pension Payment Order (PPO) processing, Assam Sewa Setu / treasury clearance, and Jeevan Pramaan DLC status.",
    purpose:
      "Helps pensioners check DDO / AG Assam authorization or Digital Life Certificate acceptance.",
    officialAuthority: "Central Pension Accounting Office / Assam State Treasury",
    officialPortalRef: {
      label: "Assam Sewa Setu Portal",
      url: "https://sewasetu.assam.gov.in/",
      authority: "Government of Assam",
    },
    requiredInformationOnPortal: ["Pension Application Number, PPO Number, or Pramaan ID"],
    requiredDocumentsSummary: "Application Reference Number or PPO / Pramaan ID.",
    preparationRequirements: ["PPO Slip or Sewa Setu Reference Receipt"],
    assistanceSteps: [
      "Open Assam Sewa Setu / Jeevan Pramaan official portal.",
      "Verify stage of audit clearance or Digital Life Certificate validation.",
    ],
    commonStatuses: [
      { label: "Under Treasury / AG Audit", description: "Pension file or DLC validation is under review." },
      { label: "Approved / Authorized", description: "PPO or Life Certificate verified and active." },
    ],
    charges: { officialFee: "₹0", storeAssistanceCharge: STORE_PRICING_FALLBACK },
    processingTime: "Immediate lookup.",
    safetyNotice: TRACKING_SAFETY_NOTICE,
    faqs: [],
    relatedServiceSlugs: [
      "ayushman-card-status",
      "ration-card-status",
      "government-scheme-assistance",
    ],
    searchKeywords: "pension application status ppo jeevan pramaan life certificate check",
    verificationStatus: "verified",
    clientConfirmationStatus: "confirmed",
    sourceReferences: ["https://sewasetu.assam.gov.in/", "https://jeevanpramaan.gov.in/"],
    lastVerifiedDate: "2026-12-13",
    is_active: true,
  },
  {
    id: 816,
    slug: "ayushman-card-status",
    name: "Ayushman Card Application Status",
    shortTitle: "Ayushman Card Status",
    categoryCode: "tracking",
    categoryName: "Application Tracking",
    subCategory: "welfare_tracking",
    subCategoryLabel: "Banking & Welfare Tracking",
    iconKey: "welfare",
    isExistingReference: false,
    canonicalRoute: "/track/ayushman-card-status/",
    description:
      "National Health Authority (NHA) PM-JAY Beneficiary Portal guidance to track Ayushman card e-KYC verification and approval.",
    purpose:
      "Helps beneficiaries verify whether their PM-JAY health card request is Approved, Pending, or Rejected.",
    officialAuthority: "National Health Authority (NHA), Government of India",
    officialPortalRef: {
      label: "Beneficiary Portal (Ayushman Bharat PM-JAY)",
      url: "https://beneficiary.nha.gov.in/",
      authority: "National Health Authority (NHA)",
    },
    requiredInformationOnPortal: [
      "Mobile Number (for OTP login directly on beneficiary.nha.gov.in)",
      "District & Family ID / Ration Card / Aadhaar search on the official NHA portal",
    ],
    requiredDocumentsSummary: "Beneficiary Family ID / Ration Card details and registered mobile.",
    preparationRequirements: [
      "Ayushman e-KYC / Request Reference or Ration Card details",
    ],
    assistanceSteps: [
      "Visit the official NHA Beneficiary Portal (beneficiary.nha.gov.in).",
      "Sign in as Beneficiary using your mobile OTP directly on the official site.",
      "Filter by State: Assam and District, then search your family record.",
      "Check card status: Approved (ready for download), Pending (ISA/SHA verification), or Rejected.",
    ],
    commonStatuses: [
      {
        label: "Pending (Sent to ISA / SHA)",
        description: "e-KYC submitted; State Health Agency is verifying family match against SECC/NFSA records.",
      },
      {
        label: "Approved",
        description: "Ayushman Card approved and ready for digital download or PVC print at User Store.",
      },
    ],
    charges: { officialFee: "₹0", storeAssistanceCharge: STORE_PRICING_FALLBACK },
    processingTime: "Immediate lookup on NHA portal.",
    safetyNotice: TRACKING_SAFETY_NOTICE,
    faqs: [
      {
        question: "Why does my Ayushman Card stay 'Pending' after e-KYC?",
        answer:
          "If there is a slight name mismatch between Aadhaar and Ration Card/SECC data, the file awaits manual verification by the State Health Agency (SHA).",
      },
    ],
    relatedServiceSlugs: [
      "ration-card-status",
      "government-scheme-assistance",
      "application-correction-assistance",
    ],
    searchKeywords:
      "ayushman card application status pmjay nha beneficiary ekyc card approval track",
    verificationStatus: "verified",
    clientConfirmationStatus: "confirmed",
    sourceReferences: ["https://beneficiary.nha.gov.in/"],
    lastVerifiedDate: "2026-12-13",
    is_active: true,
  },
  {
    id: 817,
    slug: "ration-card-status",
    name: "Ration Card Application Status",
    shortTitle: "Ration Card Status",
    categoryCode: "tracking",
    categoryName: "Application Tracking",
    subCategory: "welfare_tracking",
    subCategoryLabel: "Banking & Welfare Tracking",
    iconKey: "welfare",
    isExistingReference: false,
    canonicalRoute: "/track/ration-card-status/",
    description:
      "Assam Food, Civil Supplies & Consumer Affairs and NFSA instructions to track new Ration Card, member addition, or e-KYC status.",
    purpose:
      "Guides families to the official Assam FCSCA and NFSA portals to track Ration Card application approvals and member linking.",
    officialAuthority: "Food, Civil Supplies & Consumer Affairs, Assam / NFSA",
    officialPortalRef: {
      label: "Assam Food & Civil Supplies Portal",
      url: "https://fcsca.assam.gov.in/",
      authority: "Government of Assam",
    },
    secondaryPortal: {
      label: "National Food Security Portal (NFSA)",
      url: "https://nfsa.gov.in/",
      authority: "Department of Food & Public Distribution, GoI",
    },
    trackingProviders: [
      {
        id: "assam_fcsca",
        label: "Assam Food & Civil Supplies (State Portal)",
        authority: "Government of Assam",
        portalLabel: "Open Assam FCSCA Portal",
        portalUrl: "https://fcsca.assam.gov.in/",
        requiredInformation: [
          "Ration Card Application Reference Number / Acknowledgement ID",
        ],
        trackingInstructions: [
          "Open fcsca.assam.gov.in for Assam Food & Civil Supplies updates.",
          "Access NFSA / RCMS tracking services directly on the official Assam portal.",
        ],
      },
      {
        id: "nfsa_national",
        label: "NFSA Portal (National Ration Card Verification)",
        authority: "Government of India",
        portalLabel: "Open NFSA National Portal",
        portalUrl: "https://nfsa.gov.in/",
        requiredInformation: ["Ration Card Number / State Selection"],
        trackingInstructions: [
          "Visit nfsa.gov.in and choose Citizen Corner -> Know Your Ration Card Status.",
          "Verify active family members and FPS dealer mapping directly on the official portal.",
        ],
      },
    ],
    requiredInformationOnPortal: [
      "Ration Card Application Reference or NFSA Card Number on official portal",
    ],
    requiredDocumentsSummary: "Ration Card Acknowledgement Reference or NFSA Card Number.",
    preparationRequirements: [
      "Ration Card Application / Modification Slip",
    ],
    assistanceSteps: [
      "Select the official Assam Food & Civil Supplies or NFSA portal.",
      "Enter your application reference or Ration Card number strictly on the official government website.",
      "Verify whether member addition, Aadhaar seeding, or FPS verification is complete.",
    ],
    commonStatuses: [
      {
        label: "Pending Sub-Divisional / Inspector Check",
        description: "Local Food & Civil Supplies officer is verifying household eligibility and FPS mapping.",
      },
      {
        label: "Approved / Active on NFSA",
        description: "Ration Card updated and active for Fair Price Shop entitlements.",
      },
    ],
    charges: { officialFee: "₹0", storeAssistanceCharge: STORE_PRICING_FALLBACK },
    processingTime: "Immediate lookup on official portal.",
    safetyNotice: TRACKING_SAFETY_NOTICE,
    faqs: [
      {
        question: "How can I confirm my family members are seeded with Aadhaar on my Ration Card?",
        answer:
          "Use the official NFSA 'Know Your Ration Card Status' check or visit User Store for assisted verification.",
      },
    ],
    relatedServiceSlugs: [
      "ayushman-card-status",
      "government-scheme-assistance",
      "application-status-enquiry",
    ],
    searchKeywords:
      "ration card application status nfsa assam fcsca member add ekyc rcms track",
    verificationStatus: "verified",
    clientConfirmationStatus: "confirmed",
    sourceReferences: ["https://fcsca.assam.gov.in/", "https://nfsa.gov.in/"],
    lastVerifiedDate: "2026-12-13",
    is_active: true,
  },
  {
    id: 105,
    slug: "government-scheme-assistance",
    name: "Government Welfare Scheme Application Status",
    shortTitle: "Welfare Scheme Status",
    categoryCode: "tracking",
    categoryName: "Application Tracking",
    subCategory: "welfare_tracking",
    subCategoryLabel: "Banking & Welfare Tracking",
    iconKey: "welfare",
    isExistingReference: true,
    existingServiceId: 105,
    canonicalRoute: "/services/csc/government-scheme-assistance/",
    description:
      "Guided status lookup assistance for central and Assam state welfare applications, beneficiary lists, and e-KYC clearances.",
    purpose:
      "Directs citizens to verified NHA, NFSA, and Sewa Setu welfare portals to review application updates.",
    officialAuthority: "Central & Assam Welfare Authorities (NHA / FCSCA / Sewa Setu)",
    officialPortalRef: {
      label: "Beneficiary Portal (Ayushman Bharat PM-JAY)",
      url: "https://beneficiary.nha.gov.in/",
      authority: "National Health Authority (NHA)",
    },
    requiredInformationOnPortal: ["Scheme Application Reference / Registered Mobile OTP on official portal"],
    requiredDocumentsSummary: "Scheme Acknowledgement Slip or Beneficiary Family ID.",
    preparationRequirements: ["Welfare Scheme Acknowledgement Slip"],
    assistanceSteps: [
      "Identify the issuing welfare authority (NHA, NFSA, or Assam Sewa Setu).",
      "Check beneficiary verification status directly on the official portal.",
    ],
    commonStatuses: [
      { label: "Under Departmental Review", description: "Eligibility and family linkage records under scrutiny." },
    ],
    charges: { officialFee: "₹0", storeAssistanceCharge: STORE_PRICING_FALLBACK },
    processingTime: "Immediate lookup.",
    safetyNotice: TRACKING_SAFETY_NOTICE,
    faqs: [],
    relatedServiceSlugs: ["ayushman-card-status", "ration-card-status", "pension-status-assistance"],
    searchKeywords: "government welfare scheme application status check benefit",
    verificationStatus: "verified",
    clientConfirmationStatus: "confirmed",
    sourceReferences: ["https://beneficiary.nha.gov.in/", "https://fcsca.assam.gov.in/"],
    lastVerifiedDate: "2026-12-13",
    is_active: true,
  },

  // ==========================================
  // 6. USER STORE APPLICATION ASSISTANCE (4)
  // ==========================================
  {
    id: 818,
    slug: "application-status-enquiry",
    name: "Application Status Enquiry",
    shortTitle: "Application Status Enquiry",
    categoryCode: "tracking",
    categoryName: "Application Tracking",
    subCategory: "user_store_assistance",
    subCategoryLabel: "User Store Application Assistance",
    iconKey: "status",
    isExistingReference: false,
    canonicalRoute: "/track/application-status-enquiry/",
    isUserStoreDirectAssistance: true,
    description:
      "In-store and WhatsApp guidance if you applied for a certificate, PAN, RTO, or farmer service through User Store and need help checking its progress.",
    purpose:
      "Helps User Store customers understand which official portal handles their acknowledgement slip and obtain a guided status check.",
    officialAuthority: "User Store Assistance Desk (Guiding via Official Portals)",
    requiredInformationOnPortal: [
      "Bring your physical acknowledgement receipt when visiting User Store (never send OTPs or passwords on WhatsApp)",
    ],
    requiredDocumentsSummary: "Original Acknowledgement Slip / Application Receipt from User Store visit.",
    preparationRequirements: [
      "Original printed acknowledgement slip showing Application Reference Number",
      "Photo ID (when visiting User Store in person for OTP-protected lookups)",
    ],
    assistanceSteps: [
      "Message User Store on WhatsApp or call us to ask when your application type is typically updated (share service name only — never sensitive IDs or OTPs).",
      "Visit User Store with your printed acknowledgement slip for an assisted check on the official portal.",
      "Review current authority remarks and print an updated status sheet or approved certificate if ready.",
    ],
    commonStatuses: [
      {
        label: "Submitted via User Store",
        description: "Application was lodged on the official portal and handed over with an acknowledgement slip for authority review.",
      },
      {
        label: "Ready for Certificate Printing",
        description: "Official portal indicates approval; visit User Store to download and print.",
      },
    ],
    charges: {
      officialFee: "₹0 official portal fee.",
      storeAssistanceCharge: STORE_PRICING_FALLBACK,
    },
    processingTime: "During User Store counter hours (typically 5 minutes in-store).",
    safetyNotice: TRACKING_SAFETY_NOTICE,
    faqs: [
      {
        question: "Can User Store look up my status automatically without my acknowledgement receipt?",
        answer:
          "Official government portals require the specific Acknowledgement / Reference Number and sometimes your registered mobile OTP in person. Please bring your acknowledgement slip when visiting.",
      },
    ],
    relatedServiceSlugs: [
      "application-delay-assistance",
      "application-rejection-guidance",
      "application-correction-assistance",
    ],
    searchKeywords:
      "application status enquiry applied through user store follow up check receipt",
    verificationStatus: "verified",
    clientConfirmationStatus: "confirmed",
    sourceReferences: ["User Store Customer Support Policy"],
    lastVerifiedDate: "2026-12-13",
    is_active: true,
  },
  {
    id: 819,
    slug: "application-delay-assistance",
    name: "Application Delay Assistance",
    shortTitle: "Application Delay Help",
    categoryCode: "tracking",
    categoryName: "Application Tracking",
    subCategory: "user_store_assistance",
    subCategoryLabel: "User Store Application Assistance",
    iconKey: "complaint",
    isExistingReference: false,
    canonicalRoute: "/track/application-delay-assistance/",
    isUserStoreDirectAssistance: true,
    description:
      "Guidance for applications stuck in Pending or Under Verification beyond standard timelines across Sewa Setu, Parivahan, PAN, or welfare portals.",
    purpose:
      "Helps applicants diagnose common bottlenecks (missing DTO counter visit, unsigned form, pending e-KYC, or tax hold) and prepare next steps.",
    officialAuthority: "User Store Assistance Desk (Informational & Escalation Guidance)",
    requiredInformationOnPortal: [
      "Original acknowledgement receipt and pending portal remark (checked in person or via official portal)",
    ],
    requiredDocumentsSummary: "Acknowledgement receipt and original supporting proofs.",
    preparationRequirements: [
      "Application Reference Receipt showing submission date",
      "Any SMS or portal remark received from the issuing department",
    ],
    assistanceSteps: [
      "Inspect the exact pending stage on the official portal (e.g., pending physical counter verification vs pending officer approval).",
      "Check whether a mandatory supporting action (such as Aadhaar OTP e-KYC, Form 1A medical upload, or police inquiry follow-up) is waiting.",
      "Prepare an organized dossier or formal ARTPS / departmental reminder letter for submission to the concerned Circle Officer or DTO.",
    ],
    commonStatuses: [
      {
        label: "Pending Beyond Expected Timeline",
        description: "Often caused by awaiting physical document inspection, unpaid e-challan/fee, or departmental backlog.",
      },
      {
        label: "Additional Information Required",
        description: "Application cannot advance until the applicant clears a portal query.",
      },
    ],
    charges: {
      officialFee: "₹0",
      storeAssistanceCharge: STORE_PRICING_FALLBACK,
    },
    processingTime: "In-store assessment typically takes 5–10 minutes.",
    safetyNotice: TRACKING_SAFETY_NOTICE,
    faqs: [
      {
        question: "Can User Store expedite a government officer's approval?",
        answer:
          "No. Statutory approvals rest exclusively with the government authority. However, User Store helps verify that your file is not stalled due to missing uploads, pending OTP confirmation, or unsubmitted physical forms.",
      },
    ],
    relatedServiceSlugs: [
      "application-status-enquiry",
      "application-rejection-guidance",
      "application-correction-assistance",
    ],
    searchKeywords:
      "application delay assistance stuck pending long time rto sewasetu pan pmkisan",
    verificationStatus: "verified",
    clientConfirmationStatus: "confirmed",
    sourceReferences: ["User Store Customer Support Policy"],
    lastVerifiedDate: "2026-12-13",
    is_active: true,
  },
  {
    id: 820,
    slug: "application-rejection-guidance",
    name: "Application Rejection Guidance",
    shortTitle: "Application Rejection Help",
    categoryCode: "tracking",
    categoryName: "Application Tracking",
    subCategory: "user_store_assistance",
    subCategoryLabel: "User Store Application Assistance",
    iconKey: "complaint",
    isExistingReference: false,
    canonicalRoute: "/track/application-rejection-guidance/",
    isUserStoreDirectAssistance: true,
    description:
      "Understand official rejection reasons on PAN, Voter ID, Sewa Setu certificates, PM-KISAN, or RTO applications and prepare a clean re-application.",
    purpose:
      "Explains departmental rejection notes and identifies missing or mismatched proofs before reapplying.",
    officialAuthority: "User Store Assistance Desk (Document Audit & Re-application Guidance)",
    requiredInformationOnPortal: [
      "Rejection remark or screenshot from the official portal (reviewed in person at User Store)",
    ],
    requiredDocumentsSummary: "Rejection status printout and original identity/supporting records.",
    preparationRequirements: [
      "Rejected Application Acknowledgement Slip",
      "Original Identity, Residence, and Scheme Documents for audit",
    ],
    assistanceSteps: [
      "Review the exact reason stated by the issuing authority (such as unclear scan, name spelling mismatch, missing lineage certificate, or wrong DTO selection).",
      "Audit original documents against current official checklist requirements.",
      "Prepare corrected PDFs/scans and help submit a fresh compliant application.",
    ],
    commonStatuses: [
      {
        label: "Rejected — Document Mismatch",
        description: "Name, parent name, or date of birth differed across Aadhaar and supporting certificates.",
      },
      {
        label: "Rejected — Illegible Upload",
        description: "Scanned attachment could not be verified clearly by the reviewing officer.",
      },
    ],
    charges: {
      officialFee: "Standard portal re-application fees apply where applicable.",
      storeAssistanceCharge: STORE_PRICING_FALLBACK,
    },
    processingTime: "In-store review within 10 minutes.",
    safetyNotice: TRACKING_SAFETY_NOTICE,
    faqs: [
      {
        question: "Do I have to pay government fees again if an application is rejected?",
        answer:
          "On most government portals, once a form is formally rejected by the authority, fresh filing fees apply for a new submission—except where the portal specifically allows free re-upload/modification.",
      },
    ],
    relatedServiceSlugs: [
      "application-correction-assistance",
      "application-delay-assistance",
      "application-status-enquiry",
    ],
    searchKeywords:
      "application rejection guidance rejected reason reapply fix document mismatch",
    verificationStatus: "verified",
    clientConfirmationStatus: "confirmed",
    sourceReferences: ["User Store Customer Support Policy"],
    lastVerifiedDate: "2026-12-13",
    is_active: true,
  },
  {
    id: 821,
    slug: "application-correction-assistance",
    name: "Application Correction Assistance",
    shortTitle: "Application Correction Help",
    categoryCode: "tracking",
    categoryName: "Application Tracking",
    subCategory: "user_store_assistance",
    subCategoryLabel: "User Store Application Assistance",
    iconKey: "correction",
    isExistingReference: false,
    canonicalRoute: "/track/application-correction-assistance/",
    isUserStoreDirectAssistance: true,
    description:
      "Guided support for responding to 'Sent Back for Modification', 'Additional Information Required', and post-submission correction requests.",
    purpose:
      "Helps applicants re-upload clear documents, fix spelling discrepancies, or complete pending form corrections promptly.",
    officialAuthority: "User Store Assistance Desk (Portal Modification & Re-upload Support)",
    requiredInformationOnPortal: [
      "Modification / Query Remark from the official portal",
      "Registered mobile OTP completed directly by the applicant during in-store assistance",
    ],
    requiredDocumentsSummary: "Acknowledgement slip, portal query message, and corrected original documents.",
    preparationRequirements: [
      "Application Reference Receipt",
      "Updated or clearer original supporting proofs",
    ],
    assistanceSteps: [
      "Check the exact modification deadline and officer comment on the official portal.",
      "Scan clean, legible copies of requested documents at User Store.",
      "Complete portal re-upload or modification submission with applicant OTP verification.",
      "Save the revised acknowledgement receipt for continued tracking.",
    ],
    commonStatuses: [
      {
        label: "Additional Information Required / Sent Back",
        description: "Portal allows uploading missing proof or updating form entries within a fixed response window.",
      },
      {
        label: "Modification Submitted",
        description: "Corrected response received by the authority for re-verification.",
      },
    ],
    charges: {
      officialFee: "₹0 for most portal re-uploads; nominal fees apply for formal post-issuance amendments.",
      storeAssistanceCharge: STORE_PRICING_FALLBACK,
    },
    processingTime: "Typically 10–15 minutes in-store.",
    safetyNotice: TRACKING_SAFETY_NOTICE,
    faqs: [
      {
        question: "How quickly should I respond to an 'Additional Information Required' query?",
        answer:
          "Respond as soon as possible, because portals such as Sewa Setu and PAN processors auto-close queries if clarification documents are not uploaded within the stipulated deadline.",
      },
    ],
    relatedServiceSlugs: [
      "application-rejection-guidance",
      "application-status-enquiry",
      "pan-correction-status",
    ],
    searchKeywords:
      "application correction assistance sent back modification reupload discrepancy",
    verificationStatus: "verified",
    clientConfirmationStatus: "confirmed",
    sourceReferences: ["User Store Customer Support Policy"],
    lastVerifiedDate: "2026-12-13",
    is_active: true,
  },
];

// Unpublished draft concepts kept strictly inactive pending explicit client approval
export const proposedTrackingDraftEntries: TrackingServiceDetail[] = [
  {
    id: 981,
    slug: "automated-api-status-lookup",
    name: "Automated Cross-Portal Status API Sync",
    shortTitle: "Automated API Lookup",
    categoryCode: "tracking",
    categoryName: "Application Tracking",
    subCategory: "user_store_assistance",
    subCategoryLabel: "User Store Application Assistance",
    iconKey: "status",
    isExistingReference: false,
    canonicalRoute: "/track/automated-api-status-lookup/",
    description: "Draft integration concept requiring authorized government API credentials (not active).",
    purpose: "Pending client authorization and official API agreements.",
    officialAuthority: "Pending Authorization",
    requiredInformationOnPortal: ["Not active"],
    requiredDocumentsSummary: "Draft concept — inactive.",
    preparationRequirements: ["Unconfirmed"],
    assistanceSteps: ["Not published"],
    commonStatuses: [],
    charges: { officialFee: "N/A", storeAssistanceCharge: STORE_PRICING_FALLBACK },
    processingTime: "Not active",
    safetyNotice: TRACKING_SAFETY_NOTICE,
    faqs: [],
    relatedServiceSlugs: [],
    searchKeywords: "draft automated api",
    verificationStatus: "pending_client_confirmation",
    clientConfirmationStatus: "proposed_draft",
    sourceReferences: [],
    lastVerifiedDate: "2026-12-13",
    is_active: false,
  },
  {
    id: 982,
    slug: "sms-tracking-alerts",
    name: "SMS Status Alert Subscription",
    shortTitle: "SMS Status Alerts",
    categoryCode: "tracking",
    categoryName: "Application Tracking",
    subCategory: "user_store_assistance",
    subCategoryLabel: "User Store Application Assistance",
    iconKey: "status",
    isExistingReference: false,
    canonicalRoute: "/track/sms-tracking-alerts/",
    description: "Proposed automated SMS notification service (unpublished draft).",
    purpose: "Pending client approval.",
    officialAuthority: "Pending Authorization",
    requiredInformationOnPortal: ["Not active"],
    requiredDocumentsSummary: "Draft concept — inactive.",
    preparationRequirements: ["Unconfirmed"],
    assistanceSteps: ["Not published"],
    commonStatuses: [],
    charges: { officialFee: "N/A", storeAssistanceCharge: STORE_PRICING_FALLBACK },
    processingTime: "Not active",
    safetyNotice: TRACKING_SAFETY_NOTICE,
    faqs: [],
    relatedServiceSlugs: [],
    searchKeywords: "draft sms alerts",
    verificationStatus: "pending_client_confirmation",
    clientConfirmationStatus: "proposed_draft",
    sourceReferences: [],
    lastVerifiedDate: "2026-12-13",
    is_active: false,
  },
  {
    id: 983,
    slug: "live-queue-counter-tracker",
    name: "Live DTO Counter Queue Tracker",
    shortTitle: "DTO Queue Tracker",
    categoryCode: "tracking",
    categoryName: "Application Tracking",
    subCategory: "rto_tracking",
    subCategoryLabel: "Driving Licence & Vehicle Tracking",
    iconKey: "vehicle_info",
    isExistingReference: false,
    canonicalRoute: "/track/live-queue-counter-tracker/",
    description: "Proposed live counter token integration (unpublished draft).",
    purpose: "Pending Assam DTO digital feed confirmation.",
    officialAuthority: "Pending Authorization",
    requiredInformationOnPortal: ["Not active"],
    requiredDocumentsSummary: "Draft concept — inactive.",
    preparationRequirements: ["Unconfirmed"],
    assistanceSteps: ["Not published"],
    commonStatuses: [],
    charges: { officialFee: "N/A", storeAssistanceCharge: STORE_PRICING_FALLBACK },
    processingTime: "Not active",
    safetyNotice: TRACKING_SAFETY_NOTICE,
    faqs: [],
    relatedServiceSlugs: [],
    searchKeywords: "draft dto queue",
    verificationStatus: "pending_client_confirmation",
    clientConfirmationStatus: "proposed_draft",
    sourceReferences: [],
    lastVerifiedDate: "2026-12-13",
    is_active: false,
  },
];

export function getActiveTrackingServices(): TrackingServiceDetail[] {
  return trackingServicesList.filter((item) => item.is_active);
}

export function getNewTrackingServices(): TrackingServiceDetail[] {
  return getActiveTrackingServices().filter((item) => !item.isExistingReference);
}

export function getTrackingServiceBySlug(
  slug: string,
): TrackingServiceDetail | undefined {
  const clean = slug.trim().toLowerCase();
  if (!clean) return undefined;
  return getActiveTrackingServices().find(
    (item) => item.slug.toLowerCase() === clean,
  );
}

export function getRelatedTrackingServices(
  service: TrackingServiceDetail,
  limit = 3,
): TrackingServiceDetail[] {
  const active = getActiveTrackingServices();
  const bySlug = new Map(active.map((item) => [item.slug, item]));
  const picked: TrackingServiceDetail[] = [];

  for (const relSlug of service.relatedServiceSlugs) {
    const match = bySlug.get(relSlug);
    if (match && match.slug !== service.slug && !picked.includes(match)) {
      picked.push(match);
    }
    if (picked.length >= limit) break;
  }

  if (picked.length < limit) {
    for (const candidate of active) {
      if (candidate.slug !== service.slug && !picked.includes(candidate)) {
        picked.push(candidate);
      }
      if (picked.length >= limit) break;
    }
  }

  return picked.slice(0, limit);
}

export function filterTrackingServices(
  subCategory: string,
  searchQuery: string,
): TrackingServiceDetail[] {
  const cleanType = subCategory.trim().toLowerCase();
  const cleanQ = searchQuery.trim().replace(/\s+/g, " ").toLowerCase();

  return getActiveTrackingServices().filter((item) => {
    if (cleanType && item.subCategory.toLowerCase() !== cleanType) {
      return false;
    }
    if (!cleanQ) return true;
    const haystack = [
      item.name,
      item.shortTitle,
      item.subCategoryLabel,
      item.description,
      item.purpose,
      item.officialAuthority,
      item.searchKeywords,
      item.requiredDocumentsSummary,
      ...(item.trackingProviders?.map((p) => p.label) ?? []),
    ]
      .join(" ")
      .toLowerCase();
    return cleanQ.split(" ").every((token) => haystack.includes(token));
  });
}

export interface TrackingSelectorEntry {
  slug: string;
  name: string;
  shortTitle: string;
  subCategory: TrackingSubCategoryCode;
  subCategoryLabel: string;
  officialAuthority: string;
  canonicalRoute: string;
  isUserStoreDirectAssistance: boolean;
  portalLabel: string;
  portalUrl: string;
  portalAvailable: boolean;
  requiredInformationOnPortal: string[];
  trackingInstructions: string[];
  providers: Array<TrackingProviderOption & { portalAvailable: boolean }>;
  whatsappUrl: string;
}

export function buildTrackingSelectorCatalog(
  whatsappNumber: string,
): TrackingSelectorEntry[] {
  return getActiveTrackingServices().map((item) => {
    const basePortalUrl = item.officialPortalRef?.url ?? "";
    const basePortalAvailable = isOfficialTrackingPortalVerified(basePortalUrl);
    const providers = (item.trackingProviders ?? []).map((provider) => ({
      ...provider,
      portalAvailable: isOfficialTrackingPortalVerified(provider.portalUrl),
    }));
    const msg = item.isUserStoreDirectAssistance
      ? buildUserStoreAppliedWhatsappMessage()
      : buildTrackingWhatsappMessage(item.name);

    return {
      slug: item.slug,
      name: item.name,
      shortTitle: item.shortTitle,
      subCategory: item.subCategory,
      subCategoryLabel: item.subCategoryLabel,
      officialAuthority: item.officialAuthority,
      canonicalRoute: item.canonicalRoute,
      isUserStoreDirectAssistance: Boolean(item.isUserStoreDirectAssistance),
      portalLabel: item.officialPortalRef?.label ?? "Official Portal",
      portalUrl: basePortalUrl,
      portalAvailable: basePortalAvailable,
      requiredInformationOnPortal: item.requiredInformationOnPortal,
      trackingInstructions: item.assistanceSteps,
      providers,
      whatsappUrl: `https://wa.me/${whatsappNumber}?text=${encodeURIComponent(msg)}`,
    };
  });
}
