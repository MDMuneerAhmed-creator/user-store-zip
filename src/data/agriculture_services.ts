import {
  STORE_PRICING_FALLBACK,
  ServiceFaqItem,
  ServiceVerificationStatus,
} from "./csc_services.js";

export type AgricultureSubCategoryCode =
  | "pm_kisan_services"
  | "crop_insurance"
  | "farmer_registration"
  | "agricultural_finance"
  | "land_records"
  | "agricultural_subsidies"
  | "soil_crop_support"
  | "assam_farmer_welfare";

export type SchemeAvailabilityStatus =
  | "Currently Available"
  | "Seasonally Available"
  | "Temporarily Closed"
  | "Under Verification"
  | "Discontinued";

export interface AgricultureServiceDetail {
  id: number;
  slug: string;
  name: string;
  shortTitle: string;
  categoryCode: "agriculture";
  categoryName: string;
  subCategory: AgricultureSubCategoryCode;
  subCategoryLabel: string;
  iconKey:
    | "sprout"
    | "tractor"
    | "kisan"
    | "soil"
    | "land"
    | "credit_card"
    | "insurance"
    | "irrigation"
    | "renewal"
    | "transfer"
    | "correction"
    | "status"
    | "download"
    | "print"
    | "welfare"
    | "bank"
    | "utility"
    | "complaint";
  serviceType: string;
  schemeName?: string;
  description: string;
  purpose: string;
  officialAuthority: string;
  geographicalApplicability: string;
  schemeAvailabilityStatus: SchemeAvailabilityStatus;
  eligibility: string[];
  eligibilityNote?: string;
  schemeBenefits?: string[];
  preparationRequirements: string[];
  preparationSummary: string;
  documentChecklist?: { label: string; requirement?: "mandatory" | "conditional" }[];
  applicationSteps?: string[];
  assistanceSteps: string[];
  charges: {
    officialFee: string;
    storeAssistanceCharge: string;
    notes?: string;
  };
  pricingVerificationStatus: "confirmed" | "indicative" | "unconfirmed";
  applicationOpeningDate?: string;
  applicationDeadline?: string;
  processingTime: string;
  processingNote?: string;
  providerOptions?: string[];
  officialPortalRef?: {
    label: string;
    url: string;
    authority: string;
  };
  safetyNotice?: string;
  faqs: ServiceFaqItem[];
  relatedServiceSlugs: string[];
  searchKeywords: string;
  canonicalRoute?: string;
  verificationStatus: ServiceVerificationStatus;
  clientConfirmationStatus: "confirmed" | "proposed_draft";
  sourceReferences: string[];
  lastVerifiedDate: string;
  is_active: boolean;
}

export interface AgricultureSubCategoryOption {
  code: "" | AgricultureSubCategoryCode;
  label: string;
}

export const AGRICULTURE_SAFETY_NOTICE =
  "Government scheme eligibility and approval are determined by the responsible authority. Never share your OTP, banking password or sensitive identity information through unofficial channels.";

export const AGRICULTURE_SUB_CATEGORIES: AgricultureSubCategoryOption[] = [
  { code: "", label: "All Farmer Support Services" },
  { code: "pm_kisan_services", label: "PM-KISAN Services" },
  { code: "crop_insurance", label: "Crop Insurance" },
  { code: "farmer_registration", label: "Farmer Registration" },
  { code: "agricultural_finance", label: "Agricultural Finance" },
  { code: "land_records", label: "Land Records & Documents" },
  { code: "agricultural_subsidies", label: "Agricultural Subsidies" },
  { code: "soil_crop_support", label: "Soil & Crop Support" },
  { code: "assam_farmer_welfare", label: "Assam Farmer Schemes" },
];

export function buildAgricultureWhatsappMessage(
  serviceName: string,
  categoryType?: string,
): string {
  const lower = (serviceName || "").toLowerCase();
  if (lower.includes("jamabandi") || lower.includes("land") || lower.includes("dharitree")) {
    return [
      "Hello User Store,",
      "",
      "I would like assistance with Assam Jamabandi and land record services.",
      "",
      "Please confirm the required documents, assistance charges and procedure.",
      "",
      "Thank you.",
    ].join("\n");
  }

  return [
    "Hello User Store,",
    "",
    "I would like assistance with the following service:",
    "",
    `Service: ${serviceName}`,
    "",
    "Please confirm the eligibility requirements, required documents, assistance charges and availability.",
    "",
    "Thank you.",
  ].join("\n");
}

export const agricultureServicesList: AgricultureServiceDetail[] = [
  // ==========================================
  // 1. PM-KISAN SERVICES (Reusing ID 7 for primary service)
  // ==========================================
  {
    id: 7,
    slug: "pm-kisan-registration",
    name: "PM-KISAN New Registration Assistance",
    shortTitle: "PM-KISAN Registration",
    categoryCode: "agriculture",
    categoryName: "Agriculture & Farmer Support",
    subCategory: "pm_kisan_services",
    subCategoryLabel: "PM-KISAN Services",
    iconKey: "sprout",
    serviceType: "Citizen Assistance & Form Preparation",
    schemeName: "Pradhan Mantri Kisan Samman Nidhi (PM-KISAN)",
    description:
      "Assisted online registration for eligible landholding farmer families on the official PM-KISAN national portal.",
    purpose:
      "To guide eligible small and marginal landholding farmers in submitting new beneficiary applications for direct income support of ₹6,000 per year.",
    officialAuthority: "Ministry of Agriculture & Farmers Welfare, Government of India",
    geographicalApplicability: "All Districts of Assam / Pan-India",
    schemeAvailabilityStatus: "Currently Available",
    eligibility: [
      "Landholding farmer families with cultivable landholding in their name as per land revenue records.",
      "Applicable to small and marginal farmers across all rural and urban agricultural areas of Assam.",
      "Must have an active bank account linked with Aadhaar and seeded with NPCI DBT.",
      "Exclusions: Institutional landholders, constitutional post holders, serving/retired government employees, and income tax payees.",
    ],
    eligibilityNote:
      "Eligibility verification and physical land verification are conducted solely by district and block agricultural authorities.",
    schemeBenefits: [
      "Direct income support of ₹6,000 per annum paid in three equal four-monthly installments of ₹2,000 directly via DBT.",
    ],
    preparationRequirements: [
      "Aadhaar card of the applicant farmer",
      "Assam Land Record (Jamabandi copy / Patta and Dag details)",
      "Bank passbook copy showing IFSC and Aadhaar-seeded account",
      "Active mobile number linked to UIDAI Aadhaar",
    ],
    preparationSummary: "Aadhaar card, updated Jamabandi / land document, Aadhaar-linked bank passbook, active mobile phone.",
    documentChecklist: [
      { label: "Aadhaar Card with correct date of birth and name spelling", requirement: "mandatory" },
      { label: "Assam Land Document (Jamabandi / Computerized RoR copy)", requirement: "mandatory" },
      { label: "Bank Account Passbook (Aadhaar & NPCI DBT seeded)", requirement: "mandatory" },
      { label: "Mobile phone with Aadhaar-linked SIM for OTP verification", requirement: "mandatory" },
      { label: "Land Possession Certificate (LPC) if applicable in specific circles", requirement: "conditional" },
    ],
    assistanceSteps: [
      "Verify landholding ownership details in Assam computerized land records (Dharitree / ILRMS).",
      "Check Aadhaar name spelling against land record and bank passbook to prevent verification rejection.",
      "Navigate to the official PM-KISAN portal (pmkisan.gov.in) under New Farmer Registration.",
      "Assist farmer in entering village, block, sub-district, Dag, Patta, and land acreage details.",
      "Customer verifies Aadhaar OTP directly on the official portal.",
      "Generate and print the official application registration acknowledgement receipt.",
    ],
    charges: {
      officialFee: "Free on official government portal",
      storeAssistanceCharge: "₹50.00",
      notes: "Government registration is completely free. User Store assistance charge covers document scanning, portal entry assistance, and receipt printout.",
    },
    pricingVerificationStatus: "confirmed",
    processingTime: "15 to 45 working days for district verification",
    processingNote: "Application must be verified and approved by the State/District Nodal Agriculture Officer before installments begin.",
    officialPortalRef: {
      label: "PM-KISAN Samman Nidhi Portal",
      url: "https://pmkisan.gov.in/",
      authority: "Ministry of Agriculture & Farmers Welfare, GoI",
    },
    safetyNotice: AGRICULTURE_SAFETY_NOTICE,
    faqs: [
      {
        question: "Can User Store approve my PM-KISAN application?",
        answer:
          "No. User Store only provides form preparation and portal assistance. Approvals and beneficiary roster additions are solely determined by official Assam agricultural nodal authorities.",
      },
      {
        question: "Is having cultivable land in my name mandatory?",
        answer:
          "Yes. Under official PM-KISAN scheme rules, land title records (Jamabandi) must be registered in the name of the applicant farmer.",
      },
      {
        question: "What if my bank account is not seeded with NPCI?",
        answer:
          "Installments cannot be credited without NPCI DBT seeding. We advise visiting your bank branch or Post Office to activate DBT seeding.",
      },
    ],
    relatedServiceSlugs: [
      "pm-kisan-beneficiary-status",
      "pm-kisan-ekyc",
      "jamabandi-download",
    ],
    searchKeywords:
      "pm-kisan registration new farmer kisan samman nidhi dbt 6000 assam farmer agriculture",
    canonicalRoute: "/services/agriculture/pm-kisan-registration/",
    verificationStatus: "verified",
    clientConfirmationStatus: "confirmed",
    sourceReferences: ["https://pmkisan.gov.in/", "Department of Agriculture, Govt of Assam"],
    lastVerifiedDate: "2026-12-13",
    is_active: true,
  },
  {
    id: 701,
    slug: "pm-kisan-beneficiary-status",
    name: "PM-KISAN Beneficiary Status Assistance",
    shortTitle: "PM-KISAN Status",
    categoryCode: "agriculture",
    categoryName: "Agriculture & Farmer Support",
    subCategory: "pm_kisan_services",
    subCategoryLabel: "PM-KISAN Services",
    iconKey: "status",
    serviceType: "Status Retrieval & Verification",
    schemeName: "PM-KISAN",
    description:
      "Assisted check of PM-KISAN beneficiary status, PFMS bank response, land seeding status, and e-KYC compliance.",
    purpose:
      "To check whether an enrolled farmer's record is active, identify reasons for stopped installments, and verify land and e-KYC seeding.",
    officialAuthority: "Ministry of Agriculture & Farmers Welfare, Government of India",
    geographicalApplicability: "All Districts of Assam / Pan-India",
    schemeAvailabilityStatus: "Currently Available",
    eligibility: [
      "Registered PM-KISAN beneficiary farmer.",
      "Must have PM-KISAN Registration Number or registered mobile number.",
    ],
    preparationRequirements: [
      "PM-KISAN Registration Number (or registered mobile number)",
      "Mobile phone to receive OTP from the official portal",
    ],
    preparationSummary: "PM-KISAN Registration Number or mobile number registered with the scheme.",
    assistanceSteps: [
      "Open the Know Your Status module on the official PM-KISAN portal.",
      "Enter the farmer's Registration Number (or retrieve it via mobile number if forgotten).",
      "Customer receives and enters the official portal OTP.",
      "Inspect eligibility flags: Land Seeding (Yes/No), e-KYC Done (Yes/No), and Aadhaar Bank Seeding (Yes/No).",
      "Print clear beneficiary status summary sheet explaining any pending action required.",
    ],
    charges: {
      officialFee: "Free on official portal",
      storeAssistanceCharge: "₹30.00",
      notes: "Covers online lookup and printed status summary.",
    },
    pricingVerificationStatus: "confirmed",
    processingTime: "Instant portal retrieval (3 to 5 minutes)",
    officialPortalRef: {
      label: "PM-KISAN Portal (Beneficiary Status)",
      url: "https://pmkisan.gov.in/",
      authority: "Ministry of Agriculture & Farmers Welfare, GoI",
    },
    safetyNotice: AGRICULTURE_SAFETY_NOTICE,
    faqs: [
      {
        question: "Why has my PM-KISAN installment stopped?",
        answer:
          "Common reasons include incomplete e-KYC, missing land record seeding in the state database, or inactive Aadhaar-NPCI bank mapping.",
      },
      {
        question: "Can I find my registration number if I lost it?",
        answer:
          "Yes. We can assist you in finding your registration number using your registered mobile number on the official portal.",
      },
    ],
    relatedServiceSlugs: [
      "pm-kisan-registration",
      "pm-kisan-ekyc",
      "pm-kisan-installment-status",
    ],
    searchKeywords:
      "pm kisan beneficiary status check installment stop reason land seeding ekyc status",
    verificationStatus: "verified",
    clientConfirmationStatus: "confirmed",
    sourceReferences: ["https://pmkisan.gov.in/"],
    lastVerifiedDate: "2026-12-13",
    is_active: true,
  },
  {
    id: 702,
    slug: "pm-kisan-ekyc",
    name: "PM-KISAN e-KYC Guidance",
    shortTitle: "PM-KISAN e-KYC",
    categoryCode: "agriculture",
    categoryName: "Agriculture & Farmer Support",
    subCategory: "pm_kisan_services",
    subCategoryLabel: "PM-KISAN Services",
    iconKey: "kisan",
    serviceType: "e-KYC Guidance & Navigation",
    schemeName: "PM-KISAN",
    description:
      "Guided assistance for completing mandatory Aadhaar OTP-based e-KYC on the official PM-KISAN portal.",
    purpose:
      "To ensure registered farmers complete the mandatory periodic identity verification required by the central government to receive future installments.",
    officialAuthority: "Ministry of Agriculture & Farmers Welfare, Government of India",
    geographicalApplicability: "All Districts of Assam / Pan-India",
    schemeAvailabilityStatus: "Currently Available",
    eligibility: [
      "Enrolled PM-KISAN beneficiary.",
      "Aadhaar number linked to an active mobile phone capable of receiving UIDAI OTP.",
    ],
    preparationRequirements: [
      "Aadhaar Number",
      "Active mobile phone linked with Aadhaar for OTP verification",
    ],
    preparationSummary: "Aadhaar number and active mobile phone linked with UIDAI.",
    assistanceSteps: [
      "Open the official e-KYC portal module at pmkisan.gov.in.",
      "Enter the beneficiary's 12-digit Aadhaar number.",
      "Enter Aadhaar-registered mobile number.",
      "Customer receives UIDAI authentication OTP and enters it directly into the portal.",
      "Confirm 'e-KYC has been done successfully' response and print confirmation.",
    ],
    charges: {
      officialFee: "Free on official portal (OTP-based)",
      storeAssistanceCharge: "₹30.00",
      notes: "Assisted portal navigation and confirmation printing.",
    },
    pricingVerificationStatus: "confirmed",
    processingTime: "Immediate upon OTP validation (2 to 5 minutes)",
    officialPortalRef: {
      label: "PM-KISAN e-KYC Portal",
      url: "https://pmkisan.gov.in/",
      authority: "Ministry of Agriculture & Farmers Welfare, GoI",
    },
    safetyNotice: AGRICULTURE_SAFETY_NOTICE,
    faqs: [
      {
        question: "Is e-KYC mandatory for all PM-KISAN beneficiaries?",
        answer:
          "Yes. The Government of India mandates e-KYC for all beneficiaries. Installments remain suspended until e-KYC is completed.",
      },
      {
        question: "What if my mobile number is not linked to Aadhaar?",
        answer:
          "If your mobile number is not linked to Aadhaar, biometric e-KYC must be completed through an authorized biometric centre or Aadhaar update centre.",
      },
    ],
    relatedServiceSlugs: [
      "pm-kisan-registration",
      "pm-kisan-beneficiary-status",
      "pm-kisan-installment-status",
    ],
    searchKeywords: "pm kisan ekyc otp verification aadhaar mobile kisan e-kyc",
    verificationStatus: "verified",
    clientConfirmationStatus: "confirmed",
    sourceReferences: ["https://pmkisan.gov.in/"],
    lastVerifiedDate: "2026-12-13",
    is_active: true,
  },
  {
    id: 703,
    slug: "pm-kisan-correction",
    name: "PM-KISAN Registration Correction Assistance",
    shortTitle: "PM-KISAN Correction",
    categoryCode: "agriculture",
    categoryName: "Agriculture & Farmer Support",
    subCategory: "pm_kisan_services",
    subCategoryLabel: "PM-KISAN Services",
    iconKey: "correction",
    serviceType: "Correction & Detail Update",
    schemeName: "PM-KISAN",
    description:
      "Assistance with correcting farmer name spelling as per Aadhaar, land record discrepancies, or mobile number updates.",
    purpose:
      "To rectify data mismatches that cause payment rejections or PFMS rejection in PM-KISAN beneficiary records.",
    officialAuthority: "Ministry of Agriculture & Farmers Welfare, Government of India",
    geographicalApplicability: "All Districts of Assam / Pan-India",
    schemeAvailabilityStatus: "Currently Available",
    eligibility: [
      "Beneficiaries whose PM-KISAN payment has failed due to 'Name not matched with Aadhaar' or invalid bank details.",
    ],
    preparationRequirements: [
      "Aadhaar Card with correct name spelling",
      "Updated Assam Jamabandi / land revenue document",
      "Bank Passbook copy",
      "PM-KISAN Registration Number",
    ],
    preparationSummary: "Aadhaar card, updated land record, bank passbook, and PM-KISAN registration number.",
    assistanceSteps: [
      "Inspect current rejection code on the official PM-KISAN portal.",
      "Access 'Name Correction as per Aadhaar' or 'Updation of Self Registered Farmer' module.",
      "Enter exact legal name matching UIDAI Aadhaar record.",
      "Update land document details (Dag and Patta numbers) if flagged for land discrepancy.",
      "Submit corrected details and print acknowledgement slip.",
    ],
    charges: {
      officialFee: "Free on official portal",
      storeAssistanceCharge: "₹40.00",
      notes: "Covers document comparison, portal update assistance, and printout.",
    },
    pricingVerificationStatus: "confirmed",
    processingTime: "7 to 20 working days for departmental verification",
    officialPortalRef: {
      label: "PM-KISAN Portal",
      url: "https://pmkisan.gov.in/",
      authority: "Ministry of Agriculture & Farmers Welfare, GoI",
    },
    safetyNotice: AGRICULTURE_SAFETY_NOTICE,
    faqs: [
      {
        question: "Why does the portal show 'Aadhaar Name Mismatch'?",
        answer:
          "This occurs when the name entered during initial registration differs even slightly from the name on your UIDAI Aadhaar card.",
      },
    ],
    relatedServiceSlugs: [
      "pm-kisan-registration",
      "pm-kisan-beneficiary-status",
      "jamabandi-download",
    ],
    searchKeywords: "pm kisan correction name update aadhaar mismatch pfms rejection fix",
    verificationStatus: "verified",
    clientConfirmationStatus: "confirmed",
    sourceReferences: ["https://pmkisan.gov.in/"],
    lastVerifiedDate: "2026-12-13",
    is_active: true,
  },
  {
    id: 704,
    slug: "pm-kisan-beneficiary-list",
    name: "PM-KISAN Beneficiary List Assistance",
    shortTitle: "PM-KISAN Village List",
    categoryCode: "agriculture",
    categoryName: "Agriculture & Farmer Support",
    subCategory: "pm_kisan_services",
    subCategoryLabel: "PM-KISAN Services",
    iconKey: "sprout",
    serviceType: "Village Roster Verification",
    schemeName: "PM-KISAN",
    description:
      "Assistance in checking and downloading official village-wise PM-KISAN approved beneficiary lists for Assam villages.",
    purpose:
      "To verify whether a farmer's name is published in the approved public village beneficiary roster for their Gaon Panchayat or village.",
    officialAuthority: "Ministry of Agriculture & Farmers Welfare & Government of Assam",
    geographicalApplicability: "All Villages across Assam",
    schemeAvailabilityStatus: "Currently Available",
    eligibility: [
      "Any farmer or rural resident seeking to verify approved PM-KISAN beneficiary names in their village.",
    ],
    preparationRequirements: [
      "State (Assam)",
      "District name",
      "Sub-District / Revenue Circle name",
      "Block / Gaon Panchayat name",
      "Village name",
    ],
    preparationSummary: "District, Sub-District, Block, and Village name in Assam.",
    assistanceSteps: [
      "Navigate to the Beneficiary List section on pmkisan.gov.in.",
      "Select State: Assam, followed by District, Sub-District, Block, and Village.",
      "Generate the official village beneficiary roster.",
      "Search for the farmer's name and family members.",
      "Print the village roster page confirming active registration.",
    ],
    charges: {
      officialFee: "Free on official portal",
      storeAssistanceCharge: "₹20.00",
      notes: "Assisted portal navigation and printed list extract.",
    },
    pricingVerificationStatus: "confirmed",
    processingTime: "Instant portal retrieval (2 to 4 minutes)",
    officialPortalRef: {
      label: "PM-KISAN Portal (Beneficiary List)",
      url: "https://pmkisan.gov.in/",
      authority: "Ministry of Agriculture & Farmers Welfare, GoI",
    },
    safetyNotice: AGRICULTURE_SAFETY_NOTICE,
    faqs: [
      {
        question: "What if my name is not on the village beneficiary list?",
        answer:
          "It may mean your application is pending district verification, land re-verification, or e-KYC. We can check your individual status using your registration number.",
      },
    ],
    relatedServiceSlugs: [
      "pm-kisan-registration",
      "pm-kisan-beneficiary-status",
      "pm-kisan-installment-status",
    ],
    searchKeywords: "pm kisan beneficiary list village list assam gaon panchayat farmer names",
    verificationStatus: "verified",
    clientConfirmationStatus: "confirmed",
    sourceReferences: ["https://pmkisan.gov.in/"],
    lastVerifiedDate: "2026-12-13",
    is_active: true,
  },
  {
    id: 705,
    slug: "pm-kisan-installment-status",
    name: "PM-KISAN Installment Status Assistance",
    shortTitle: "Installment Status",
    categoryCode: "agriculture",
    categoryName: "Agriculture & Farmer Support",
    subCategory: "pm_kisan_services",
    subCategoryLabel: "PM-KISAN Services",
    iconKey: "status",
    serviceType: "Payment Tracking",
    schemeName: "PM-KISAN",
    description:
      "Assistance in checking installment release details, FTO generation status, and bank credit dates.",
    purpose:
      "To verify whether government installment funds (₹2,000) have been released, FTO signed, or if a transaction failed at the bank end.",
    officialAuthority: "Ministry of Agriculture & Farmers Welfare, Government of India",
    geographicalApplicability: "All Districts of Assam / Pan-India",
    schemeAvailabilityStatus: "Currently Available",
    eligibility: [
      "Registered PM-KISAN beneficiary awaiting installment credit.",
    ],
    preparationRequirements: [
      "PM-KISAN Registration Number or registered mobile number",
    ],
    preparationSummary: "Registration number or mobile number registered with PM-KISAN.",
    assistanceSteps: [
      "Retrieve beneficiary details on the official PM-KISAN portal.",
      "Check installment ledger (Installment 1 through latest 18th+ installment).",
      "Verify 'FTO is Generated and Payment confirmation is pending' or 'Payment Done' details.",
      "Inspect bank credit date and UTR number for successful installments.",
      "Provide printed payment verification summary.",
    ],
    charges: {
      officialFee: "Free on official portal",
      storeAssistanceCharge: "₹30.00",
      notes: "Covers portal lookup and payment tracking printout.",
    },
    pricingVerificationStatus: "confirmed",
    processingTime: "Instant portal retrieval (3 to 5 minutes)",
    officialPortalRef: {
      label: "PM-KISAN Portal",
      url: "https://pmkisan.gov.in/",
      authority: "Ministry of Agriculture & Farmers Welfare, GoI",
    },
    safetyNotice: AGRICULTURE_SAFETY_NOTICE,
    faqs: [
      {
        question: "What does 'FTO is Generated' mean?",
        answer:
          "It means the Fund Transfer Order has been generated by the government and sent to your bank for credit via PFMS DBT.",
      },
    ],
    relatedServiceSlugs: [
      "pm-kisan-beneficiary-status",
      "pm-kisan-ekyc",
      "pm-kisan-registration",
    ],
    searchKeywords: "pm kisan installment status 2000 payment date fto generated udr utr",
    verificationStatus: "verified",
    clientConfirmationStatus: "confirmed",
    sourceReferences: ["https://pmkisan.gov.in/"],
    lastVerifiedDate: "2026-12-13",
    is_active: true,
  },

  // ==========================================
  // 2. CROP INSURANCE (PMFBY)
  // ==========================================
  {
    id: 706,
    slug: "pmfby-registration",
    name: "Pradhan Mantri Fasal Bima Yojana (PMFBY) Registration Guidance",
    shortTitle: "PMFBY Registration",
    categoryCode: "agriculture",
    categoryName: "Agriculture & Farmer Support",
    subCategory: "crop_insurance",
    subCategoryLabel: "Crop Insurance",
    iconKey: "insurance",
    serviceType: "Insurance Enrollment Guidance",
    schemeName: "Pradhan Mantri Fasal Bima Yojana (PMFBY)",
    description:
      "Guided assistance for crop insurance registration, premium estimation, and document preparation for Kharif and Rabi seasons in Assam.",
    purpose:
      "To assist farmers in insuring notified crops against natural calamities, pests, and diseases under government-subsidized premium rates.",
    officialAuthority: "Ministry of Agriculture & Farmers Welfare & Assam Agriculture Department",
    geographicalApplicability: "Notified Districts & Crops in Assam (Kharif / Rabi)",
    schemeAvailabilityStatus: "Seasonally Available",
    eligibility: [
      "All farmers including sharecroppers and tenant farmers growing notified crops in notified areas of Assam.",
      "Applicable for loanee farmers (through bank KCC) and non-loanee farmers (direct enrollment).",
      "Registration must occur before the seasonal cutoff deadline announced by the State Level Coordination Committee.",
    ],
    eligibilityNote:
      "Crop coverage is limited to notified crops in specific revenue circles as determined by Assam state government notifications.",
    schemeBenefits: [
      "Comprehensive risk insurance from pre-sowing to post-harvest losses due to non-preventable natural risks.",
      "Heavily subsidized farmer premium share: 2% of sum insured for Kharif food/oilseeds, 1.5% for Rabi crops, and 5% for commercial/horticultural crops.",
    ],
    preparationRequirements: [
      "Aadhaar Card",
      "Land Record copy (Jamabandi / Land Possession Certificate / LPC)",
      "Sowing Certificate / Crop Sowing Declaration signed by Village Head / Gaonbura / VLEW",
      "Active bank account passbook with IFSC",
      "Tenant agreement / Landlord consent declaration (for sharecroppers)",
    ],
    preparationSummary: "Aadhaar card, Jamabandi/LPC, crop sowing certificate, bank passbook.",
    documentChecklist: [
      { label: "Aadhaar Card of the farmer", requirement: "mandatory" },
      { label: "Land Record (Jamabandi or Land Possession Certificate)", requirement: "mandatory" },
      { label: "Sowing Certificate / Self-Declaration of crop sown", requirement: "mandatory" },
      { label: "Bank Account Passbook with IFSC", requirement: "mandatory" },
      { label: "Sharecropper / Tenant Farmer Agreement (if cultivating leased land)", requirement: "conditional" },
    ],
    assistanceSteps: [
      "Check state seasonal notification to verify if the farmer's crop and revenue circle are currently notified.",
      "Calculate statutory farmer premium share using the official PMFBY premium calculator.",
      "Verify land document (Jamabandi) and crop acreage to ensure accurate survey/Dag mapping.",
      "Assist in completing online farmer application on the official PMFBY portal (pmfby.gov.in).",
      "Print official insurance application receipt with unique policy reference number.",
    ],
    charges: {
      officialFee: "Statutory farmer premium share as notified (1.5% to 5% of sum insured)",
      storeAssistanceCharge: "₹50.00",
      notes: "Statutory insurance premium is paid directly to the empaneled insurance company. User Store assistance charge covers checklist audit, form assistance, and policy receipt printing.",
    },
    pricingVerificationStatus: "confirmed",
    processingTime: "Seasonal enrollment window; policy issued upon bank/portal reconciliation",
    processingNote: "Enrollment cut-off dates are fixed per season (usually July 31 for Kharif and December 31 for Rabi).",
    officialPortalRef: {
      label: "PMFBY Official Portal",
      url: "https://pmfby.gov.in/",
      authority: "Ministry of Agriculture & Farmers Welfare, GoI",
    },
    safetyNotice: AGRICULTURE_SAFETY_NOTICE,
    faqs: [
      {
        question: "Can User Store guarantee insurance claim payment?",
        answer:
          "No. Insurance coverage, claims, and loss assessments are governed strictly by the empaneled insurance company and government crop-cutting experiments (CCEs).",
      },
      {
        question: "Are non-loanee farmers eligible for PMFBY?",
        answer:
          "Yes. Non-loanee farmers can voluntarily enroll by providing land records, crop sowing certificates, and bank details on the PMFBY portal.",
      },
    ],
    relatedServiceSlugs: [
      "crop-insurance-status",
      "crop-insurance-claim-status",
      "crop-loss-reporting",
      "jamabandi-download",
    ],
    searchKeywords: "pmfby crop insurance registration kharif rabi fasal bima assam premium",
    verificationStatus: "verified",
    clientConfirmationStatus: "confirmed",
    sourceReferences: ["https://pmfby.gov.in/", "Directorate of Agriculture, Assam"],
    lastVerifiedDate: "2026-12-13",
    is_active: true,
  },
  {
    id: 707,
    slug: "crop-insurance-status",
    name: "Crop Insurance Application Status Assistance",
    shortTitle: "Insurance Status",
    categoryCode: "agriculture",
    categoryName: "Agriculture & Farmer Support",
    subCategory: "crop_insurance",
    subCategoryLabel: "Crop Insurance",
    iconKey: "status",
    serviceType: "Application Status Check",
    schemeName: "PMFBY",
    description:
      "Assistance in checking PMFBY application status, policy approval, and insurance company acceptance.",
    purpose:
      "To verify whether a submitted crop insurance application has been accepted and a policy certificate issued by the empaneled insurer.",
    officialAuthority: "Ministry of Agriculture & Farmers Welfare / PMFBY",
    geographicalApplicability: "All Districts of Assam",
    schemeAvailabilityStatus: "Currently Available",
    eligibility: [
      "Farmers who have applied for PMFBY crop insurance during the current or previous agricultural seasons.",
    ],
    preparationRequirements: [
      "Application Reference Number / Policy Number / Registered Mobile Number",
    ],
    preparationSummary: "PMFBY application reference number or registered mobile number.",
    assistanceSteps: [
      "Access the Application Status tab on pmfby.gov.in.",
      "Enter the Application Receipt Number.",
      "Customer provides the verification CAPTCHA/OTP.",
      "Review policy issuance status, insured acreage, and sum insured.",
      "Print insurance certificate or application status sheet.",
    ],
    charges: {
      officialFee: "Free on official portal",
      storeAssistanceCharge: "₹30.00",
      notes: "Online lookup and printed policy status sheet.",
    },
    pricingVerificationStatus: "confirmed",
    processingTime: "Instant portal retrieval (3 to 5 minutes)",
    officialPortalRef: {
      label: "PMFBY Portal (Application Status)",
      url: "https://pmfby.gov.in/",
      authority: "Ministry of Agriculture & Farmers Welfare, GoI",
    },
    safetyNotice: AGRICULTURE_SAFETY_NOTICE,
    faqs: [
      {
        question: "How do I find my crop insurance policy number?",
        answer:
          "Your policy number is generated once the insurance company reconciles your premium payment. We can look it up using your application reference number.",
      },
    ],
    relatedServiceSlugs: [
      "pmfby-registration",
      "crop-insurance-claim-status",
      "crop-loss-reporting",
    ],
    searchKeywords: "crop insurance status pmfby policy certificate check assam fasal bima",
    verificationStatus: "verified",
    clientConfirmationStatus: "confirmed",
    sourceReferences: ["https://pmfby.gov.in/"],
    lastVerifiedDate: "2026-12-13",
    is_active: true,
  },
  {
    id: 708,
    slug: "crop-insurance-claim-status",
    name: "Crop Insurance Claim Status Assistance",
    shortTitle: "Insurance Claim Status",
    categoryCode: "agriculture",
    categoryName: "Agriculture & Farmer Support",
    subCategory: "crop_insurance",
    subCategoryLabel: "Crop Insurance",
    iconKey: "insurance",
    serviceType: "Claim Tracking",
    schemeName: "PMFBY",
    description:
      "Tracking crop insurance claim settlements, bank credit details, and compensation status under PMFBY.",
    purpose:
      "To check whether compensation for seasonal yield loss, localized calamity, or mid-season adversity has been approved and credited to the farmer's bank account.",
    officialAuthority: "PMFBY & Empaneled Insurance Companies",
    geographicalApplicability: "All Districts of Assam",
    schemeAvailabilityStatus: "Currently Available",
    eligibility: [
      "Insured farmers who filed a claim or are in notified crop-cutting loss areas.",
    ],
    preparationRequirements: [
      "Policy Number or Application Reference Number",
      "Bank Account Number linked with PMFBY",
    ],
    preparationSummary: "Policy number, application number, or linked bank account number.",
    assistanceSteps: [
      "Open the Claim Status verification module on the official PMFBY portal.",
      "Enter policy number or bank account credentials.",
      "Query claim sanction details: Gross Loss %, Sanctioned Amount, and Settlement Reference.",
      "Check PFMS DBT transfer confirmation status.",
      "Print claim status report for bank verification.",
    ],
    charges: {
      officialFee: "Free on official portal",
      storeAssistanceCharge: "₹30.00",
      notes: "Covers claim tracking and printed documentation.",
    },
    pricingVerificationStatus: "confirmed",
    processingTime: "Instant portal retrieval (3 to 5 minutes)",
    officialPortalRef: {
      label: "PMFBY Official Portal",
      url: "https://pmfby.gov.in/",
      authority: "Ministry of Agriculture & Farmers Welfare, GoI",
    },
    safetyNotice: AGRICULTURE_SAFETY_NOTICE,
    faqs: [
      {
        question: "How is crop loss calculated in PMFBY?",
        answer:
          "Widespread yield loss is determined by government Crop Cutting Experiments (CCEs) comparing actual yield against threshold yield. Localized damage is surveyed individually.",
      },
    ],
    relatedServiceSlugs: [
      "crop-loss-reporting",
      "pmfby-registration",
      "crop-insurance-status",
    ],
    searchKeywords: "crop insurance claim status pmfby compensation payment pfms dbt assam",
    verificationStatus: "verified",
    clientConfirmationStatus: "confirmed",
    sourceReferences: ["https://pmfby.gov.in/"],
    lastVerifiedDate: "2026-12-13",
    is_active: true,
  },
  {
    id: 709,
    slug: "crop-loss-reporting",
    name: "Crop Loss Reporting Guidance",
    shortTitle: "Crop Loss Reporting",
    categoryCode: "agriculture",
    categoryName: "Agriculture & Farmer Support",
    subCategory: "crop_insurance",
    subCategoryLabel: "Crop Insurance",
    iconKey: "complaint",
    serviceType: "Advisory & Intimation Assistance",
    schemeName: "PMFBY",
    description:
      "Assistance in preparing and submitting mandatory crop loss intimations within 72 hours of localized disasters (flood, hailstorm, inundation).",
    purpose:
      "To ensure farmers report localized damage to the insurance company and district agriculture authorities within the statutory 72-hour window.",
    officialAuthority: "PMFBY, District Agriculture Office & Insurance Companies",
    geographicalApplicability: "All Districts of Assam",
    schemeAvailabilityStatus: "Currently Available",
    eligibility: [
      "Farmers with active PMFBY insurance coverage who have suffered crop loss due to hailstorm, landslide, inundation, or post-harvest cyclonic rains.",
      "Must be reported strictly within 72 hours of the disaster event.",
    ],
    eligibilityNote:
      "Intimation must occur within 72 hours of the calamity; delayed reporting may result in claim rejection under PMFBY guidelines.",
    preparationRequirements: [
      "PMFBY Policy Number / Certificate",
      "Date, time, and cause of calamity (e.g. flood, severe hailstorm)",
      "Survey / Dag number and affected acreage",
      "Photographs showing crop damage in the field",
    ],
    preparationSummary: "Policy number, date/cause of calamity, Dag number, and damage photos.",
    assistanceSteps: [
      "Verify the 72-hour intimation deadline based on the calamity occurrence date.",
      "Guide the farmer through the official Crop Insurance App (NCIP) loss intimation workflow.",
      "Provide official toll-free intimation guidance for the empaneled insurance company for Assam.",
      "Draft a written crop damage notice addressed to the local Agriculture Development Officer (ADO).",
      "Print submission proof and intimation acknowledgement reference.",
    ],
    charges: {
      officialFee: "Free of charge",
      storeAssistanceCharge: "₹30.00",
      notes: "Guidance, app intimation assistance, and notice printing.",
    },
    pricingVerificationStatus: "confirmed",
    processingTime: "Immediate submission; field survey within 7 to 10 days",
    officialPortalRef: {
      label: "PMFBY Portal (Crop Loss Intimation)",
      url: "https://pmfby.gov.in/",
      authority: "Ministry of Agriculture & Farmers Welfare, GoI",
    },
    safetyNotice: AGRICULTURE_SAFETY_NOTICE,
    faqs: [
      {
        question: "What is the 72-hour rule in crop insurance?",
        answer:
          "For localized calamities (such as hailstorm, landslide, or inundation), farmers must inform the insurer or district agriculture office within 72 hours to trigger a physical field survey.",
      },
    ],
    relatedServiceSlugs: [
      "crop-insurance-claim-status",
      "pmfby-registration",
      "crop-insurance-status",
    ],
    searchKeywords: "crop loss reporting 72 hours flood hailstorm damage intimation pmfby assam",
    verificationStatus: "verified",
    clientConfirmationStatus: "confirmed",
    sourceReferences: ["https://pmfby.gov.in/"],
    lastVerifiedDate: "2026-12-13",
    is_active: true,
  },

  // ==========================================
  // 3. FARMER REGISTRATION
  // ==========================================
  {
    id: 710,
    slug: "farmer-id-registration",
    name: "Farmer ID Registration Guidance",
    shortTitle: "Farmer ID Guidance",
    categoryCode: "agriculture",
    categoryName: "Agriculture & Farmer Support",
    subCategory: "farmer_registration",
    subCategoryLabel: "Farmer Registration",
    iconKey: "kisan",
    serviceType: "Digital Identity Guidance",
    schemeName: "AgriStack / National Digital Agriculture Registry",
    description:
      "Information and guidance on obtaining the official digital Farmer ID under the central AgriStack and Assam digital agriculture framework.",
    purpose:
      "To help farmers prepare required documentation and verify land parcel linkages for seamless enrollment in the national digital farmer registry.",
    officialAuthority: "Department of Agriculture & Farmers Welfare, GoI / Government of Assam",
    geographicalApplicability: "Assam Districts (Rolled out in phases via AgriStack)",
    schemeAvailabilityStatus: "Currently Available",
    eligibility: [
      "Farmers possessing cultivable land in Assam recorded in computerized land records.",
      "Valid Aadhaar card linked to an active mobile phone.",
    ],
    eligibilityNote:
      "Direct self-generation is subject to state nodal rollout; registration camps and portal modules are coordinated by the Assam Agriculture Department.",
    schemeBenefits: [
      "Unique digital farmer identifier connecting land records, crop data, and government welfare benefits.",
      "Faster access to subsidies, Kisan Credit Cards, crop insurance, and minimum support price (MSP) procurement.",
    ],
    preparationRequirements: [
      "Aadhaar Card",
      "Assam Land Record (Jamabandi copy showing Dag and Patta numbers)",
      "Mobile number linked to Aadhaar",
      "Bank Account details",
    ],
    preparationSummary: "Aadhaar card, Jamabandi copy, and Aadhaar-linked mobile phone.",
    assistanceSteps: [
      "Verify landholding record availability on the Assam ILRMS Dharitree system.",
      "Check that the farmer's name in the land record matches the Aadhaar identity document.",
      "Guide farmer through the official DA&FW AgriStack portal or state registration guidelines.",
      "Prepare a structured document portfolio for block/camp verification.",
      "Print digital farmer registration summary.",
    ],
    charges: {
      officialFee: "Free",
      storeAssistanceCharge: "₹40.00",
      notes: "Document verification, land record linking check, and summary printing.",
    },
    pricingVerificationStatus: "confirmed",
    processingTime: "Dependent on state digital registry verification camp",
    officialPortalRef: {
      label: "Department of Agriculture & Farmers Welfare Portal",
      url: "https://agriwelfare.gov.in/",
      authority: "Ministry of Agriculture & Farmers Welfare, GoI",
    },
    safetyNotice: AGRICULTURE_SAFETY_NOTICE,
    faqs: [
      {
        question: "What is AgriStack and Farmer ID?",
        answer:
          "AgriStack is a digital public infrastructure initiated by the Government of India creating a unique digital identity for each farmer linked to verified land records.",
      },
      {
        question: "Does User Store generate the Farmer ID directly?",
        answer:
          "No. Farmer IDs are issued solely by government nodal authorities. We assist with document preparation and portal guidance.",
      },
    ],
    relatedServiceSlugs: [
      "farmer-registry-assistance",
      "farmer-registration-status",
      "jamabandi-download",
    ],
    searchKeywords: "farmer id registration agristack digital farmer card assam kisan id",
    verificationStatus: "verified",
    clientConfirmationStatus: "confirmed",
    sourceReferences: ["https://agriwelfare.gov.in/", "Directorate of Agriculture, Assam"],
    lastVerifiedDate: "2026-12-13",
    is_active: true,
  },
  {
    id: 711,
    slug: "farmer-registry-assistance",
    name: "Farmer Registry Assistance",
    shortTitle: "Farmer Registry",
    categoryCode: "agriculture",
    categoryName: "Agriculture & Farmer Support",
    subCategory: "farmer_registration",
    subCategoryLabel: "Farmer Registration",
    iconKey: "sprout",
    serviceType: "Registry Enrollment Assistance",
    schemeName: "State Farmer Database",
    description:
      "Assistance in enrolling in the state farmer database maintained by the Directorate of Agriculture, Assam.",
    purpose:
      "To ensure small, marginal, and tenant farmers are listed in official department rosters for seed distribution, subsidies, and disaster relief.",
    officialAuthority: "Directorate of Agriculture, Government of Assam",
    geographicalApplicability: "All Agricultural Circles of Assam",
    schemeAvailabilityStatus: "Currently Available",
    eligibility: [
      "Resident farmers of Assam engaged in agricultural or horticultural cultivation.",
    ],
    preparationRequirements: [
      "Aadhaar Card or Voter ID",
      "Land Jamabandi copy or Certificate from Gaonbura / Village Head",
      "Bank Account details",
    ],
    preparationSummary: "Identity proof, land record copy, and bank passbook.",
    assistanceSteps: [
      "Check farmer's revenue village and block jurisdiction.",
      "Verify land particulars and crop classification.",
      "Assist in filling out state farmer enumeration forms.",
      "Compile supporting certificates for the local Agriculture Development Officer (ADO).",
      "Print farmer database submission receipt.",
    ],
    charges: {
      officialFee: "Free",
      storeAssistanceCharge: "₹40.00",
      notes: "Document drafting, portal entry assistance, and printouts.",
    },
    pricingVerificationStatus: "confirmed",
    processingTime: "10 to 20 working days upon field verification",
    officialPortalRef: {
      label: "Directorate of Agriculture, Assam",
      url: "https://diragri.assam.gov.in/",
      authority: "Government of Assam",
    },
    safetyNotice: AGRICULTURE_SAFETY_NOTICE,
    faqs: [
      {
        question: "Why should I register in the Assam Farmer Registry?",
        answer:
          "Being listed in the state registry is necessary to receive departmental free seed mini-kits, subsidized machinery, and state relief during floods.",
      },
    ],
    relatedServiceSlugs: [
      "farmer-id-registration",
      "farmer-registration-status",
      "assam-agri-dept-schemes",
    ],
    searchKeywords: "farmer registry assam state database agriculture department enrollment",
    verificationStatus: "verified",
    clientConfirmationStatus: "confirmed",
    sourceReferences: ["https://diragri.assam.gov.in/"],
    lastVerifiedDate: "2026-12-13",
    is_active: true,
  },
  {
    id: 712,
    slug: "farmer-registration-status",
    name: "Farmer Registration Status Assistance",
    shortTitle: "Farmer Reg Status",
    categoryCode: "agriculture",
    categoryName: "Agriculture & Farmer Support",
    subCategory: "farmer_registration",
    subCategoryLabel: "Farmer Registration",
    iconKey: "status",
    serviceType: "Status Retrieval",
    description:
      "Tracking the status of submitted state farmer registration or AgriStack farmer enrollment applications in Assam.",
    purpose:
      "To verify whether a farmer's application has been verified by the village extension worker (VLEW) and entered into the master database.",
    officialAuthority: "Assam Agriculture Department / AgriStack",
    geographicalApplicability: "All Districts of Assam",
    schemeAvailabilityStatus: "Currently Available",
    eligibility: [
      "Farmers who have submitted registration forms at camps or online portals.",
    ],
    preparationRequirements: [
      "Application Acknowledgement Number or Aadhaar Number",
    ],
    preparationSummary: "Registration acknowledgement number or Aadhaar number.",
    assistanceSteps: [
      "Access the state/national farmer status query module.",
      "Enter the farmer's application reference.",
      "Check current stage: Field Verification, Block Approval, or Active.",
      "Print updated tracking summary.",
    ],
    charges: {
      officialFee: "Free",
      storeAssistanceCharge: "₹30.00",
      notes: "Status lookup and printout.",
    },
    pricingVerificationStatus: "confirmed",
    processingTime: "Instant portal retrieval (3 to 5 minutes)",
    officialPortalRef: {
      label: "Directorate of Agriculture, Assam",
      url: "https://diragri.assam.gov.in/",
      authority: "Government of Assam",
    },
    safetyNotice: AGRICULTURE_SAFETY_NOTICE,
    faqs: [
      {
        question: "How long does field verification take?",
        answer:
          "Field verification is typically conducted within 10 to 20 days by the local Agriculture Development Officer or VLEW.",
      },
    ],
    relatedServiceSlugs: [
      "farmer-id-registration",
      "farmer-registry-assistance",
      "pm-kisan-beneficiary-status",
    ],
    searchKeywords: "farmer registration status track application assam agristack",
    verificationStatus: "verified",
    clientConfirmationStatus: "confirmed",
    sourceReferences: ["https://diragri.assam.gov.in/"],
    lastVerifiedDate: "2026-12-13",
    is_active: true,
  },
  {
    id: 713,
    slug: "farmer-profile-correction",
    name: "Farmer Profile Correction Guidance",
    shortTitle: "Farmer Profile Correction",
    categoryCode: "agriculture",
    categoryName: "Agriculture & Farmer Support",
    subCategory: "farmer_registration",
    subCategoryLabel: "Farmer Registration",
    iconKey: "correction",
    serviceType: "Profile Modification Guidance",
    description:
      "Guidance on updating phone numbers, corrected land survey numbers, or personal details in state farmer records.",
    purpose:
      "To update outdated phone numbers or land details in state farmer records to ensure continued benefit delivery.",
    officialAuthority: "Directorate of Agriculture, Assam",
    geographicalApplicability: "All Districts of Assam",
    schemeAvailabilityStatus: "Currently Available",
    eligibility: [
      "Registered farmers needing updates in land schedule, mobile number, or bank details.",
    ],
    preparationRequirements: [
      "Aadhaar Card",
      "Updated Jamabandi copy",
      "Bank Passbook copy",
    ],
    preparationSummary: "Aadhaar card, updated land Jamabandi, and bank passbook.",
    assistanceSteps: [
      "Identify the incorrect or outdated entry in the farmer profile.",
      "Prepare application form for modification with supporting land and identity documents.",
      "Submit change request on the portal or draft formal request letter for the District Agriculture Office.",
      "Print acknowledgement slip.",
    ],
    charges: {
      officialFee: "Free",
      storeAssistanceCharge: "₹30.00",
      notes: "Document drafting and portal assistance.",
    },
    pricingVerificationStatus: "confirmed",
    processingTime: "10 to 20 working days for administrative review",
    officialPortalRef: {
      label: "Directorate of Agriculture, Assam",
      url: "https://diragri.assam.gov.in/",
      authority: "Government of Assam",
    },
    safetyNotice: AGRICULTURE_SAFETY_NOTICE,
    faqs: [
      {
        question: "Can I update my phone number in the farmer registry?",
        answer:
          "Yes. Updating your mobile number ensures you receive official SMS alerts regarding subsidies and training programmes.",
      },
    ],
    relatedServiceSlugs: [
      "farmer-registry-assistance",
      "pm-kisan-correction",
      "jamabandi-download",
    ],
    searchKeywords: "farmer profile correction update phone number change land records assam",
    verificationStatus: "verified",
    clientConfirmationStatus: "confirmed",
    sourceReferences: ["https://diragri.assam.gov.in/"],
    lastVerifiedDate: "2026-12-13",
    is_active: true,
  },

  // ==========================================
  // 4. AGRICULTURAL FINANCE (KCC)
  // ==========================================
  {
    id: 714,
    slug: "kisan-credit-card",
    name: "Kisan Credit Card Application Guidance",
    shortTitle: "KCC Guidance",
    categoryCode: "agriculture",
    categoryName: "Agriculture & Farmer Support",
    subCategory: "agricultural_finance",
    subCategoryLabel: "Agricultural Finance",
    iconKey: "credit_card",
    serviceType: "Credit Application Preparation",
    schemeName: "Kisan Credit Card (KCC) Scheme",
    description:
      "Assistance in preparing the 1-page simplified Kisan Credit Card application form, compiling land records, and organizing bank documentation.",
    purpose:
      "To help farmers obtain institutional credit for crop cultivation, agricultural inputs, and post-harvest expenses at government-subsidized interest rates.",
    officialAuthority: "Reserve Bank of India, NABARD & Authorized Lending Banks",
    geographicalApplicability: "All Commercial, Cooperative & RRB Banks in Assam",
    schemeAvailabilityStatus: "Currently Available",
    eligibility: [
      "All farmers—individuals/joint borrowers who are owner-cultivators.",
      "Tenant farmers, oral lessees, and sharecroppers.",
      "Self Help Groups (SHGs) or Joint Liability Groups (JLGs) of farmers.",
      "Must have cultivable landholding or verified cultivation agreement.",
    ],
    eligibilityNote:
      "Loan appraisal, credit limits, and final sanction are decided solely by the lending bank branch (e.g. AGVB, SBI, PNB, Apex Bank).",
    schemeBenefits: [
      "Affordable crop loan credit limit based on crop cultivation scale and acreage.",
      "Effective interest rate of 4% per annum for prompt repayment (7% base rate minus 3% prompt repayment incentive).",
      "Collateral-free agricultural loans up to ₹1.60 lakh under current RBI guidelines.",
    ],
    preparationRequirements: [
      "Filled 1-page simplified KCC application form",
      "Land Record copy (Assam Jamabandi / Land Possession Certificate showing crop area)",
      "Aadhaar Card and PAN Card (or Form 60)",
      "Passport-size photographs (2 copies)",
      "No-Dues Certificate or declaration from previous lending banks",
    ],
    preparationSummary: "1-page KCC form, Jamabandi/LPC, Aadhaar, PAN card, passport photos.",
    documentChecklist: [
      { label: "Simplified 1-page KCC application form", requirement: "mandatory" },
      { label: "Assam Land Document (Jamabandi copy or LPC)", requirement: "mandatory" },
      { label: "Identity Proof (Aadhaar Card)", requirement: "mandatory" },
      { label: "Address Proof (Voter ID or Aadhaar)", requirement: "mandatory" },
      { label: "Passport-size recent photographs (2 copies)", requirement: "mandatory" },
      { label: "PAN Card or Form 60", requirement: "mandatory" },
      { label: "Sharecropper affidavit / lease agreement (if non-landowner)", requirement: "conditional" },
    ],
    assistanceSteps: [
      "Download and prepare the official 1-page simplified KCC form.",
      "Assist farmer in verifying crop acreage and land particulars against their Jamabandi.",
      "Ensure Aadhaar, PAN, and address credentials match the applicant details.",
      "Assemble a clean, indexed application dossier for submission at the farmer's local bank branch.",
      "Provide guidance on bank branch submission and tracking.",
    ],
    charges: {
      officialFee: "No loan processing fee for limits up to ₹1.60 lakh as per RBI norms",
      storeAssistanceCharge: "₹50.00",
      notes: "User Store provides form typing, document organization, and photocopying. Loans are disbursed solely by authorized banks.",
    },
    pricingVerificationStatus: "confirmed",
    processingTime: "14 to 21 working days for bank processing & field inspection",
    processingNote: "Banks are mandated under RBI circulars to dispose of KCC applications within 14 days of receiving complete documentation.",
    officialPortalRef: {
      label: "Reserve Bank of India Portal",
      url: "https://www.rbi.org.in/",
      authority: "Reserve Bank of India",
    },
    safetyNotice:
      "User Store does not provide loans, assess credit scores, or collect banking PINs or OTPs. Loan sanctions and disbursements are conducted strictly by authorized banks.",
    faqs: [
      {
        question: "Is collateral required for a Kisan Credit Card?",
        answer:
          "Under RBI norms, agricultural loans up to ₹1.60 lakh do not require mortgage or collateral security.",
      },
      {
        question: "Can PM-KISAN beneficiaries apply for KCC easily?",
        answer:
          "Yes. The central government introduced a 1-page simplified KCC form specifically for registered PM-KISAN beneficiaries.",
      },
    ],
    relatedServiceSlugs: [
      "kisan-credit-card-renewal",
      "agricultural-credit-schemes",
      "jamabandi-download",
    ],
    searchKeywords: "kisan credit card kcc application loan form nabard rbi agvb sbi assam",
    verificationStatus: "verified",
    clientConfirmationStatus: "confirmed",
    sourceReferences: ["https://www.rbi.org.in/", "https://pmkisan.gov.in/"],
    lastVerifiedDate: "2026-12-13",
    is_active: true,
  },
  {
    id: 715,
    slug: "kisan-credit-card-renewal",
    name: "Kisan Credit Card Renewal Guidance",
    shortTitle: "KCC Renewal",
    categoryCode: "agriculture",
    categoryName: "Agriculture & Farmer Support",
    subCategory: "agricultural_finance",
    subCategoryLabel: "Agricultural Finance",
    iconKey: "renewal",
    serviceType: "Annual Renewal Guidance",
    schemeName: "Kisan Credit Card",
    description:
      "Assistance with annual KCC review documentation, updated crop cultivation declarations, and interest subvention compliance.",
    purpose:
      "To help existing KCC holders submit annual crop declarations to renew their credit limit and preserve the 3% prompt repayment interest subvention.",
    officialAuthority: "Respective Lending Bank & RBI",
    geographicalApplicability: "All Districts of Assam",
    schemeAvailabilityStatus: "Currently Available",
    eligibility: [
      "Existing KCC holders with satisfactory repayment history seeking annual limit renewal.",
    ],
    preparationRequirements: [
      "Existing KCC account passbook",
      "Updated Jamabandi / crop declaration",
      "Aadhaar Card",
    ],
    preparationSummary: "Existing KCC passbook, updated Jamabandi, and Aadhaar card.",
    assistanceSteps: [
      "Review the existing KCC account statement and renewal due date.",
      "Obtain and verify updated Jamabandi copy to reflect current landholdings.",
      "Prepare annual crop cultivation declaration letter for the bank manager.",
      "Photocopy and organize documentation for branch submission.",
    ],
    charges: {
      officialFee: "As per bank policy",
      storeAssistanceCharge: "₹30.00",
      notes: "Document preparation and photocopy assistance.",
    },
    pricingVerificationStatus: "confirmed",
    processingTime: "7 to 14 working days at the branch",
    officialPortalRef: {
      label: "Reserve Bank of India Portal",
      url: "https://www.rbi.org.in/",
      authority: "Reserve Bank of India",
    },
    safetyNotice: AGRICULTURE_SAFETY_NOTICE,
    faqs: [
      {
        question: "Why must KCC be renewed annually?",
        answer:
          "KCC credit limits are valid for 5 years but require annual review with current crop declarations to maintain the interest subvention benefit.",
      },
    ],
    relatedServiceSlugs: [
      "kisan-credit-card",
      "agricultural-credit-schemes",
      "jamabandi-download",
    ],
    searchKeywords: "kcc renewal annual review interest subvention kisan credit card assam",
    verificationStatus: "verified",
    clientConfirmationStatus: "confirmed",
    sourceReferences: ["https://www.rbi.org.in/"],
    lastVerifiedDate: "2026-12-13",
    is_active: true,
  },
  {
    id: 716,
    slug: "agricultural-credit-schemes",
    name: "Agricultural Credit Scheme Information",
    shortTitle: "Credit Scheme Info",
    categoryCode: "agriculture",
    categoryName: "Agriculture & Farmer Support",
    subCategory: "agricultural_finance",
    subCategoryLabel: "Agricultural Finance",
    iconKey: "bank",
    serviceType: "Informational Advisory",
    schemeName: "Agricultural Credit Policies",
    description:
      "Informational guidance on institutional credit facilities including Agriculture Infrastructure Fund (AIF), Kisan Rin Portal, and animal husbandry KCC.",
    purpose:
      "To provide clear, verified information on official credit schemes, interest subvention norms, and eligibility guidelines without collecting financial credentials.",
    officialAuthority: "NABARD & Ministry of Agriculture & Farmers Welfare",
    geographicalApplicability: "Pan-India & Assam",
    schemeAvailabilityStatus: "Currently Available",
    eligibility: [
      "Farmers, Agri-entrepreneurs, FPOs, and Self Help Groups seeking agricultural credit information.",
    ],
    preparationRequirements: [
      "Identity details and agricultural activity description",
    ],
    preparationSummary: "Information on intended agricultural activity and landholding scale.",
    assistanceSteps: [
      "Review official circulars from NABARD and Ministry of Agriculture.",
      "Explain interest subvention, credit guarantee cover, and repayment terms.",
      "Provide official guidance pamphlets and authorized bank branch contacts.",
    ],
    charges: {
      officialFee: "Free informational guidance",
      storeAssistanceCharge: "₹30.00",
      notes: "Consultation and scheme overview printout.",
    },
    pricingVerificationStatus: "confirmed",
    processingTime: "Instant consultation (10 to 15 minutes)",
    officialPortalRef: {
      label: "Department of Financial Services Portal",
      url: "https://pmjdy.gov.in/",
      authority: "Ministry of Finance, GoI",
    },
    safetyNotice: AGRICULTURE_SAFETY_NOTICE,
    faqs: [
      {
        question: "Is KCC available for dairy and fisheries?",
        answer:
          "Yes. The government extends KCC working capital loans up to ₹2.00 lakh for animal husbandry, dairy, and fisheries farmers.",
      },
    ],
    relatedServiceSlugs: [
      "kisan-credit-card",
      "kisan-credit-card-renewal",
      "agricultural-equipment-subsidy",
    ],
    searchKeywords: "agricultural credit schemes nabard aif animal husbandry dairy kcc assam",
    verificationStatus: "verified",
    clientConfirmationStatus: "confirmed",
    sourceReferences: ["https://www.rbi.org.in/", "https://pmjdy.gov.in/"],
    lastVerifiedDate: "2026-12-13",
    is_active: true,
  },

  // ==========================================
  // 5. LAND RECORDS & DOCUMENTS (Assam Dharitree / ILRMS)
  // ==========================================
  {
    id: 717,
    slug: "jamabandi-download",
    name: "Assam Jamabandi Download Assistance",
    shortTitle: "Jamabandi Download",
    categoryCode: "agriculture",
    categoryName: "Agriculture & Farmer Support",
    subCategory: "land_records",
    subCategoryLabel: "Land Records & Documents",
    iconKey: "land",
    serviceType: "Digital Document Retrieval & Printing",
    schemeName: "ILRMS Dharitree Computerized Land Records",
    description:
      "Assisted online search, viewing, and high-resolution printing of computerized Assam Jamabandi (Record of Rights / RoR) copies from official state portals.",
    purpose:
      "To help landowners and farmers download computerized Jamabandi copies required for PM-KISAN, crop insurance, KCC loans, and administrative records.",
    officialAuthority: "Revenue & Disaster Management Department, Government of Assam",
    geographicalApplicability: "All Settled Revenue Circles of Assam",
    schemeAvailabilityStatus: "Currently Available",
    eligibility: [
      "Any landowner, legal heir, or interested party possessing valid revenue jurisdiction details for the land parcel.",
    ],
    eligibilityNote:
      "Informational Jamabandi printouts reflect computerized state land records for reference and do not substitute for certified court-admissible title deeds issued by the Circle Officer.",
    preparationRequirements: [
      "District name in Assam",
      "Revenue Circle name",
      "Mouza name",
      "Village name (Lot / Gaon)",
      "Patta Number (e.g. Periodic Patta / Khiraj Myadi / Eksona) and/or Dag (Survey) Number",
      "Name of Pattadar (landowner) for verification",
    ],
    preparationSummary: "District, Circle, Mouza, Village, Patta number, or Dag number.",
    documentChecklist: [
      { label: "Revenue Circle and Mouza details", requirement: "mandatory" },
      { label: "Village name", requirement: "mandatory" },
      { label: "Patta Number or Dag Number", requirement: "mandatory" },
      { label: "Recorded Pattadar name for cross-verification", requirement: "conditional" },
    ],
    assistanceSteps: [
      "Access the official Assam ILRMS Dharitree portal (ilrms.assam.gov.in).",
      "Select the specific District, Circle, Mouza, and Village.",
      "Search by Dag Number, Patta Number, or Pattadar name.",
      "Verify land schedule details: Patta Type, Total Area (Bigha-Katha-Lessa), and registered co-owners.",
      "Generate clean, high-resolution Jamabandi printout on legal or A4 paper.",
    ],
    charges: {
      officialFee: "Free for online viewing / informational RoR copy",
      storeAssistanceCharge: "₹40.00",
      notes: "Covers portal search, verification, and legal-size printout.",
    },
    pricingVerificationStatus: "confirmed",
    processingTime: "Instant portal retrieval and printing (3 to 7 minutes)",
    officialPortalRef: {
      label: "Assam ILRMS Dharitree Portal",
      url: "https://ilrms.assam.gov.in/",
      authority: "Revenue & Disaster Management Dept, Govt of Assam",
    },
    safetyNotice:
      "Informational Jamabandi copies reflect currently computerized state land records. Downloading a land record does not create or transfer legal ownership.",
    faqs: [
      {
        question: "Is this computerized Jamabandi acceptable for PM-KISAN?",
        answer:
          "Yes. Computerized Jamabandi copies from Dharitree are widely accepted as proof of landholding for PM-KISAN and PMFBY applications.",
      },
      {
        question: "How do I get a certified legal copy of my Jamabandi?",
        answer:
          "Certified copies with official seals can be applied for through the Assam Sewa Setu portal or at the Revenue Circle Office.",
      },
    ],
    relatedServiceSlugs: [
      "dharitree-land-records",
      "land-ownership-records",
      "land-mutation-guidance",
      "pm-kisan-registration",
    ],
    searchKeywords:
      "jamabandi download assam land record dharitree ilrms ror patta dag bigha katha lessa",
    canonicalRoute: "/services/agriculture/jamabandi-download/",
    verificationStatus: "verified",
    clientConfirmationStatus: "confirmed",
    sourceReferences: ["https://ilrms.assam.gov.in/", "Revenue & Disaster Management Dept, Assam"],
    lastVerifiedDate: "2026-12-13",
    is_active: true,
  },
  {
    id: 718,
    slug: "dharitree-land-records",
    name: "Dharitree Land Record Assistance",
    shortTitle: "Dharitree Land Records",
    categoryCode: "agriculture",
    categoryName: "Agriculture & Farmer Support",
    subCategory: "land_records",
    subCategoryLabel: "Land Records & Documents",
    iconKey: "land",
    serviceType: "Portal Lookup & Navigation",
    schemeName: "Dharitree Assam",
    description:
      "Guided navigation of the Dharitree portal for checking land classification, revenue village maps, and Dag details.",
    purpose:
      "To assist citizens in locating land parcels, checking land classification (Basti, Rupit, Faringati), and confirming revenue circle jurisdiction.",
    officialAuthority: "Directorate of Land Records & Surveys (DLRS), Assam",
    geographicalApplicability: "All Districts of Assam",
    schemeAvailabilityStatus: "Currently Available",
    eligibility: [
      "Citizens seeking land classification and revenue record verification in Assam.",
    ],
    preparationRequirements: [
      "District, Circle, Village, and Dag/Patta number",
    ],
    preparationSummary: "District, Circle, Village, and Dag or Patta number.",
    assistanceSteps: [
      "Navigate to Dharitree online citizen service portal.",
      "Input circle and village schedules.",
      "Check land classification (agricultural vs residential/commercial).",
      "Verify registered acreage and co-pattadars.",
      "Print land parcel detail sheet.",
    ],
    charges: {
      officialFee: "Free for public online verification",
      storeAssistanceCharge: "₹40.00",
      notes: "Online search and printed record sheet.",
    },
    pricingVerificationStatus: "confirmed",
    processingTime: "Instant portal retrieval (3 to 5 minutes)",
    officialPortalRef: {
      label: "Assam ILRMS Dharitree Portal",
      url: "https://ilrms.assam.gov.in/",
      authority: "Revenue & Disaster Management Dept, Govt of Assam",
    },
    safetyNotice: AGRICULTURE_SAFETY_NOTICE,
    faqs: [
      {
        question: "What is land classification in Assam?",
        answer:
          "Assam land records classify land as Basti (homestead), Rupit (paddy cultivation), Faringati (dry crop), etc., which determines revenue assessment and agricultural eligibility.",
      },
    ],
    relatedServiceSlugs: [
      "jamabandi-download",
      "land-ownership-records",
      "land-mutation-guidance",
    ],
    searchKeywords: "dharitree assam land record search classification rupit basti dag patta",
    verificationStatus: "verified",
    clientConfirmationStatus: "confirmed",
    sourceReferences: ["https://ilrms.assam.gov.in/"],
    lastVerifiedDate: "2026-12-13",
    is_active: true,
  },
  {
    id: 719,
    slug: "land-ownership-records",
    name: "Land Ownership Record Assistance",
    shortTitle: "Ownership Records",
    categoryCode: "agriculture",
    categoryName: "Agriculture & Farmer Support",
    subCategory: "land_records",
    subCategoryLabel: "Land Records & Documents",
    iconKey: "land",
    serviceType: "Ownership Schedule Search",
    schemeName: "Assam Land Records",
    description:
      "Assistance in searching registered Pattadar names, co-ownership shares, and land schedule particulars across Assam revenue circles.",
    purpose:
      "To help families verify inherited or shared land schedules before applying for partition, mutation, or agricultural schemes.",
    officialAuthority: "Revenue & Disaster Management Department, Assam",
    geographicalApplicability: "All Districts of Assam",
    schemeAvailabilityStatus: "Currently Available",
    eligibility: [
      "Pattadars, legal heirs, and co-sharers of land in Assam.",
    ],
    preparationRequirements: [
      "Pattadar Name, Father's Name, Village, and Revenue Circle",
    ],
    preparationSummary: "Pattadar name, father's/husband's name, village, and circle.",
    assistanceSteps: [
      "Search landholding by recorded owner name on the official database.",
      "Verify Patta type (Periodic/Khiraj Myadi/Annual Patta).",
      "Check registered shares of all co-pattadars listed on the record.",
      "Print ownership schedule summary.",
    ],
    charges: {
      officialFee: "Free for online search",
      storeAssistanceCharge: "₹40.00",
      notes: "Search assistance and printout.",
    },
    pricingVerificationStatus: "confirmed",
    processingTime: "Instant portal retrieval (3 to 5 minutes)",
    officialPortalRef: {
      label: "Mission Basundhara Portal",
      url: "https://basundhara.assam.gov.in/",
      authority: "Government of Assam",
    },
    safetyNotice: AGRICULTURE_SAFETY_NOTICE,
    faqs: [
      {
        question: "Can I find all land parcels registered under my name?",
        answer:
          "Yes, if the revenue village and circle records are computerized, we can search by recorded Pattadar name.",
      },
    ],
    relatedServiceSlugs: [
      "jamabandi-download",
      "dharitree-land-records",
      "land-mutation-guidance",
    ],
    searchKeywords: "land ownership record pattadar search assam periodic patta co-owners",
    verificationStatus: "verified",
    clientConfirmationStatus: "confirmed",
    sourceReferences: ["https://basundhara.assam.gov.in/", "https://ilrms.assam.gov.in/"],
    lastVerifiedDate: "2026-12-13",
    is_active: true,
  },
  {
    id: 720,
    slug: "land-mutation-guidance",
    name: "Land Mutation Application Guidance",
    shortTitle: "Mutation Guidance",
    categoryCode: "agriculture",
    categoryName: "Agriculture & Farmer Support",
    subCategory: "land_records",
    subCategoryLabel: "Land Records & Documents",
    iconKey: "transfer",
    serviceType: "Application Guidance & Checklist Audit",
    schemeName: "Mission Basundhara / Assam Sewa Setu",
    description:
      "Guided assistance for preparing online land mutation applications (by right of inheritance or registered deed) under Mission Basundhara and Sewa Setu.",
    purpose:
      "To guide citizens through the document checklist and online filing process for updating land records following inheritance, sale, or gift.",
    officialAuthority: "Revenue & Disaster Management Department, Assam / Mission Basundhara",
    geographicalApplicability: "All Districts of Assam",
    schemeAvailabilityStatus: "Currently Available",
    eligibility: [
      "Legal heirs of deceased recorded Pattadars (Mutation by Inheritance).",
      "Buyers with registered sale deeds (Mutation by Registered Deed).",
    ],
    eligibilityNote:
      "Mutation approvals are granted solely by the Circle Officer after statutory public notice and verification.",
    preparationRequirements: [
      "Registered Sale Deed / Gift Deed / Legal Heir Certificate",
      "Death Certificate of original Pattadar (for inheritance)",
      "Up-to-date Land Revenue Receipt (Khajana receipt)",
      "Existing Jamabandi copy",
      "Aadhaar / Voter ID of applicant",
    ],
    preparationSummary: "Registered deed or legal heir certificate, Khajana receipt, Jamabandi copy, and ID proof.",
    documentChecklist: [
      { label: "Registered Deed or Legal Heir Certificate / Next of Kin Certificate", requirement: "mandatory" },
      { label: "Death Certificate of deceased Pattadar (for inheritance)", requirement: "conditional" },
      { label: "Current Land Revenue Payment Receipt (Khajana)", requirement: "mandatory" },
      { label: "Copy of current Jamabandi showing Dag/Patta", requirement: "mandatory" },
      { label: "Aadhaar Card and Mobile Number of applicant", requirement: "mandatory" },
    ],
    assistanceSteps: [
      "Determine mutation category: by Inheritance (office/field) or by Registered Deed.",
      "Verify that previous land revenue (Khajana) is fully paid up to date.",
      "Check Dag and Patta numbers on the sale deed against the computerized Jamabandi.",
      "Assist in navigating the Mission Basundhara / Sewa Setu online application module.",
      "Scan and format required deeds and death certificates to prescribed file specifications.",
      "Print official application acknowledgement with tracking ARN.",
    ],
    charges: {
      officialFee: "Statutory mutation fees as notified by Govt of Assam",
      storeAssistanceCharge: "₹60.00",
      notes: "Covers document preparation, deed scanning, portal filing assistance, and ARN printout.",
    },
    pricingVerificationStatus: "confirmed",
    processingTime: "30 to 45 working days as per ARTPS statutory timelines",
    officialPortalRef: {
      label: "Mission Basundhara Portal",
      url: "https://basundhara.assam.gov.in/",
      authority: "Government of Assam",
    },
    safetyNotice:
      "User Store does not approve land transfers or decide ownership disputes. Mutation orders are issued solely by the Revenue Circle Officer.",
    faqs: [
      {
        question: "What is Mission Basundhara in Assam?",
        answer:
          "Mission Basundhara is the Government of Assam's flagship initiative streamlining land revenue services, mutation, partition, and land record corrections online.",
      },
      {
        question: "Can I apply for mutation if revenue dues are pending?",
        answer:
          "No. Up-to-date payment of land revenue (Khajana) is required before a mutation application can be processed.",
      },
    ],
    relatedServiceSlugs: [
      "land-revenue-payment",
      "land-record-correction",
      "jamabandi-download",
    ],
    searchKeywords: "land mutation application guidance mission basundhara sewa setu inheritance deed assam",
    verificationStatus: "verified",
    clientConfirmationStatus: "confirmed",
    sourceReferences: ["https://basundhara.assam.gov.in/", "https://sewasetu.assam.gov.in/"],
    lastVerifiedDate: "2026-12-13",
    is_active: true,
  },
  {
    id: 721,
    slug: "land-revenue-payment",
    name: "Land Revenue Payment Guidance",
    shortTitle: "Land Revenue (Khajana)",
    categoryCode: "agriculture",
    categoryName: "Agriculture & Farmer Support",
    subCategory: "land_records",
    subCategoryLabel: "Land Records & Documents",
    iconKey: "utility",
    serviceType: "Payment Guidance & Receipt Retrieval",
    schemeName: "Assam e-Khajana / ILRMS",
    description:
      "Assistance with online land revenue assessment viewing, e-Khajana payment guidance, and official digital dakhila (revenue receipt) download.",
    purpose:
      "To help landowners check annual land revenue demand and obtain verified e-Khajana dakhila receipts required for all land transactions.",
    officialAuthority: "Revenue & Disaster Management Department, Assam",
    geographicalApplicability: "All Revenue Circles of Assam",
    schemeAvailabilityStatus: "Currently Available",
    eligibility: [
      "Recorded Pattadars or authorized family members paying land revenue in Assam.",
    ],
    preparationRequirements: [
      "Revenue Circle, Mouza, Village, and Patta Number",
      "Previous Khajana receipt or Pattadar name",
    ],
    preparationSummary: "District, Circle, Village, Patta number, and previous Khajana receipt.",
    assistanceSteps: [
      "Access the Assam Sewa Setu e-Khajana portal.",
      "Enter circle, mouza, village, and patta details.",
      "View calculated government land revenue dues and cess assessment.",
      "Assist customer in completing direct payment via official treasury gateway.",
      "Download and print official digital revenue payment dakhila.",
    ],
    charges: {
      officialFee: "Official government land revenue assessment based on land class and acreage",
      storeAssistanceCharge: "₹30.00",
      notes: "Online lookup, payment guidance, and dakhila receipt printing.",
    },
    pricingVerificationStatus: "confirmed",
    processingTime: "Instant receipt generation upon payment confirmation",
    officialPortalRef: {
      label: "Assam Sewa Setu / e-District",
      url: "https://sewasetu.assam.gov.in/",
      authority: "Government of Assam",
    },
    safetyNotice: AGRICULTURE_SAFETY_NOTICE,
    faqs: [
      {
        question: "What is an e-Khajana Dakhila?",
        answer:
          "An e-Khajana Dakhila is the official computerized receipt issued by the Government of Assam confirming payment of annual land revenue.",
      },
    ],
    relatedServiceSlugs: [
      "land-mutation-guidance",
      "jamabandi-download",
      "land-record-correction",
    ],
    searchKeywords: "land revenue payment e-khajana dakhila receipt ilrms sewa setu assam",
    verificationStatus: "verified",
    clientConfirmationStatus: "confirmed",
    sourceReferences: ["https://sewasetu.assam.gov.in/", "https://ilrms.assam.gov.in/"],
    lastVerifiedDate: "2026-12-13",
    is_active: true,
  },
  {
    id: 722,
    slug: "land-record-correction",
    name: "Land Record Correction Assistance",
    shortTitle: "Land Correction",
    categoryCode: "agriculture",
    categoryName: "Agriculture & Farmer Support",
    subCategory: "land_records",
    subCategoryLabel: "Land Records & Documents",
    iconKey: "correction",
    serviceType: "Correction & Application Preparation",
    schemeName: "Mission Basundhara",
    description:
      "Assistance in drafting online requests for correcting typographical errors, wrong name spelling, or area mismatches in Assam computerized land records.",
    purpose:
      "To help landowners correct clerical mistakes in computerized Jamabandis under active Mission Basundhara correction windows.",
    officialAuthority: "Directorate of Land Records & Mission Basundhara, Assam",
    geographicalApplicability: "All Districts of Assam",
    schemeAvailabilityStatus: "Currently Available",
    eligibility: [
      "Recorded Pattadars whose computerized records contain spelling mistakes, incorrect father's names, or legacy data entry errors.",
    ],
    preparationRequirements: [
      "Existing Jamabandi copy showing error",
      "Supporting identity proof (Aadhaar / Voter ID / PAN)",
      "Registered Sale Deed / Historical revenue documents",
    ],
    preparationSummary: "Jamabandi copy, identity proof, and supporting registered deed/records.",
    assistanceSteps: [
      "Identify the specific error type (Pattadar Name, Area discrepancy, or Patta status).",
      "Gather documentary proof supporting the correct entry.",
      "Access Mission Basundhara online portal under the relevant correction service.",
      "Assist in uploading scanned supporting deeds and identity cards.",
      "Print application tracking acknowledgement.",
    ],
    charges: {
      officialFee: "As notified under Mission Basundhara guidelines",
      storeAssistanceCharge: "₹50.00",
      notes: "Document drafting, portal entry assistance, and receipt printout.",
    },
    pricingVerificationStatus: "confirmed",
    processingTime: "45 to 60 working days involving Circle Officer field hearing",
    officialPortalRef: {
      label: "Mission Basundhara Portal",
      url: "https://basundhara.assam.gov.in/",
      authority: "Government of Assam",
    },
    safetyNotice: AGRICULTURE_SAFETY_NOTICE,
    faqs: [
      {
        question: "Can name spelling on a Jamabandi be corrected online?",
        answer:
          "Yes. Under Mission Basundhara, clerical corrections in Pattadar names matching supporting Aadhaar/deeds can be applied for online.",
      },
    ],
    relatedServiceSlugs: [
      "land-mutation-guidance",
      "jamabandi-download",
      "dharitree-land-records",
    ],
    searchKeywords: "land record correction mission basundhara jamabandi spelling fix assam",
    verificationStatus: "verified",
    clientConfirmationStatus: "confirmed",
    sourceReferences: ["https://basundhara.assam.gov.in/"],
    lastVerifiedDate: "2026-12-13",
    is_active: true,
  },

  // ==========================================
  // 6. AGRICULTURAL SUBSIDIES
  // ==========================================
  {
    id: 723,
    slug: "agricultural-equipment-subsidy",
    name: "Agricultural Equipment Subsidy Guidance",
    shortTitle: "Equipment Subsidy",
    categoryCode: "agriculture",
    categoryName: "Agriculture & Farmer Support",
    subCategory: "agricultural_subsidies",
    subCategoryLabel: "Agricultural Subsidies",
    iconKey: "tractor",
    serviceType: "Subsidy Application Guidance",
    schemeName: "Sub-Mission on Agricultural Mechanization (SMAM)",
    description:
      "Guidance on government subsidies for agricultural equipment (rotavators, power tillers, sprayers, threshers) through the official DBT portal.",
    purpose:
      "To guide small and marginal farmers on applying for 40% to 50% government subsidies on approved farm machinery.",
    officialAuthority: "Directorate of Agriculture, Assam / DA&FW, GoI",
    geographicalApplicability: "All Districts of Assam",
    schemeAvailabilityStatus: "Seasonally Available",
    eligibility: [
      "Small and marginal farmers holding cultivable land in Assam.",
      "Women farmers, SC/ST farmers receive higher subsidy preference under SMAM guidelines.",
      "Must not have received subsidy for the same equipment category in the preceding 3 to 5 years.",
    ],
    schemeBenefits: [
      "Subsidies ranging from 40% to 50% (up to scheme caps) on approved agricultural machinery models from empaneled manufacturers.",
    ],
    preparationRequirements: [
      "Aadhaar Card",
      "Assam Land Jamabandi copy",
      "Bank Passbook copy showing Aadhaar link",
      "Passport photo",
      "Quotation / proforma invoice from empaneled machinery dealer",
    ],
    preparationSummary: "Aadhaar, Jamabandi, bank passbook, passport photo, and dealer quotation.",
    assistanceSteps: [
      "Check current portal opening status on the official Farmech / Assam Agriculture portal.",
      "Verify eligible machinery categories and empaneled dealer quotations.",
      "Assist farmer in registering on the national agricultural mechanization portal (farmech.dac.gov.in).",
      "Scan and upload land document, bank passbook, and quotation.",
      "Print application acknowledgement and subsidy lottery reference.",
    ],
    charges: {
      officialFee: "Free application; subsidized machinery cost as per scheme rules",
      storeAssistanceCharge: "₹50.00",
      notes: "Assisted portal registration, document scanning, and receipt printout.",
    },
    pricingVerificationStatus: "confirmed",
    processingTime: "Seasonal portal window; allotment based on departmental selection",
    officialPortalRef: {
      label: "Farm Machinery & Mechanization Portal (SMAM)",
      url: "https://farmech.dac.gov.in/",
      authority: "DA&FW, Government of India",
    },
    safetyNotice:
      "User Store does not sell machinery or approve subsidies. Beneficiary selection and subsidy sanctions are conducted solely by government agricultural departments.",
    faqs: [
      {
        question: "What machines are covered under agricultural equipment subsidy?",
        answer:
          "Power tillers, brush cutters, power sprayers, rotavators, water pump sets, and mini threshers from approved manufacturers.",
      },
    ],
    relatedServiceSlugs: [
      "farm-mechanization-assistance",
      "irrigation-subsidy-guidance",
      "agricultural-subsidy-status",
    ],
    searchKeywords: "agricultural equipment subsidy smam farm machinery rotavator power tiller assam",
    verificationStatus: "verified",
    clientConfirmationStatus: "confirmed",
    sourceReferences: ["https://farmech.dac.gov.in/", "Directorate of Agriculture, Assam"],
    lastVerifiedDate: "2026-12-13",
    is_active: true,
  },
  {
    id: 724,
    slug: "farm-mechanization-assistance",
    name: "Farm Mechanization Scheme Assistance",
    shortTitle: "Farm Mechanization",
    categoryCode: "agriculture",
    categoryName: "Agriculture & Farmer Support",
    subCategory: "agricultural_subsidies",
    subCategoryLabel: "Agricultural Subsidies",
    iconKey: "tractor",
    serviceType: "Scheme Information & Form Preparation",
    schemeName: "State Farm Mechanization Programme",
    description:
      "Assistance with state agricultural mechanization schemes, custom hiring centre (CHC) incentives, and power tiller allotment guidance.",
    purpose:
      "To help farmer groups, FPOs, and progressive farmers access departmental mechanization grants in Assam.",
    officialAuthority: "Department of Agriculture, Government of Assam",
    geographicalApplicability: "All Agricultural Sub-Divisions of Assam",
    schemeAvailabilityStatus: "Seasonally Available",
    eligibility: [
      "Individual farmers, Self Help Groups, and Farmer Producer Organizations (FPOs) registered in Assam.",
    ],
    preparationRequirements: [
      "Land records, Aadhaar, Bank passbook, Group resolution (for SHGs/FPOs)",
    ],
    preparationSummary: "Land records, Aadhaar, bank passbook, and group registration details.",
    assistanceSteps: [
      "Check departmental circulars for active farm mechanization drives.",
      "Review eligibility criteria for individual vs group Custom Hiring Centres.",
      "Assist in completing departmental application dossiers.",
      "Organize supporting land and identity documentation for the District Agriculture Office.",
    ],
    charges: {
      officialFee: "Free",
      storeAssistanceCharge: "₹50.00",
      notes: "Document preparation and dossier formatting.",
    },
    pricingVerificationStatus: "confirmed",
    processingTime: "Seasonal notification window",
    officialPortalRef: {
      label: "Directorate of Agriculture, Assam",
      url: "https://diragri.assam.gov.in/",
      authority: "Government of Assam",
    },
    safetyNotice: AGRICULTURE_SAFETY_NOTICE,
    faqs: [
      {
        question: "Can farmer groups apply for Custom Hiring Centres in Assam?",
        answer:
          "Yes. Under state mechanization programmes, registered farmer groups can apply for higher financial assistance to establish shared machinery hubs.",
      },
    ],
    relatedServiceSlugs: [
      "agricultural-equipment-subsidy",
      "irrigation-subsidy-guidance",
      "agricultural-subsidy-status",
    ],
    searchKeywords: "farm mechanization scheme assam power tiller custom hiring centre chc grant",
    verificationStatus: "verified",
    clientConfirmationStatus: "confirmed",
    sourceReferences: ["https://diragri.assam.gov.in/"],
    lastVerifiedDate: "2026-12-13",
    is_active: true,
  },
  {
    id: 725,
    slug: "irrigation-subsidy-guidance",
    name: "Irrigation Subsidy Guidance",
    shortTitle: "Irrigation Subsidy",
    categoryCode: "agriculture",
    categoryName: "Agriculture & Farmer Support",
    subCategory: "agricultural_subsidies",
    subCategoryLabel: "Agricultural Subsidies",
    iconKey: "irrigation",
    serviceType: "Subsidy Advisory & Form Support",
    schemeName: "Pradhan Mantri Krishi Sinchayee Yojana (PMKSY - Per Drop More Crop)",
    description:
      "Guidance on micro-irrigation subsidies (drip and sprinkler systems) and solar-powered agricultural pumps in Assam.",
    purpose:
      "To help farmers prepare applications for government subsidies on water-efficient irrigation equipment and solar water pumps.",
    officialAuthority: "Directorate of Agriculture & Irrigation Department, Assam",
    geographicalApplicability: "All Districts of Assam",
    schemeAvailabilityStatus: "Seasonally Available",
    eligibility: [
      "Farmers owning cultivable land with an assured water source (borewell, pond, or river).",
      "Preference given to small and marginal farmers under PMKSY guidelines.",
    ],
    schemeBenefits: [
      "Subsidies up to 55% for small/marginal farmers and 45% for other farmers on micro-irrigation systems.",
    ],
    preparationRequirements: [
      "Jamabandi copy showing water source access",
      "Aadhaar Card",
      "Bank Passbook copy",
      "Field sketch / land area measurement",
    ],
    preparationSummary: "Jamabandi copy, Aadhaar, bank passbook, and field water source details.",
    assistanceSteps: [
      "Check active departmental notification under PMKSY / PM-KUSUM in Assam.",
      "Verify crop type (horticulture/vegetables) and suitable irrigation method (drip/sprinkler).",
      "Assist in filling out the departmental subsidy application form.",
      "Compile dossier for submission to the District Agriculture Development Office.",
    ],
    charges: {
      officialFee: "Free application; subsidized equipment pricing as per scheme guidelines",
      storeAssistanceCharge: "₹50.00",
      notes: "Application preparation, sketch formatting, and document printing.",
    },
    pricingVerificationStatus: "confirmed",
    processingTime: "Seasonal window; field inspection 15 to 30 days",
    officialPortalRef: {
      label: "Directorate of Agriculture, Assam",
      url: "https://diragri.assam.gov.in/",
      authority: "Government of Assam",
    },
    safetyNotice: AGRICULTURE_SAFETY_NOTICE,
    faqs: [
      {
        question: "Does the government provide subsidies for solar pumps in Assam?",
        answer:
          "Yes. Under PM-KUSUM and state renewable initiatives, subsidies are provided for installing standalone solar agricultural water pumps.",
      },
    ],
    relatedServiceSlugs: [
      "agricultural-equipment-subsidy",
      "farm-mechanization-assistance",
      "agricultural-subsidy-status",
    ],
    searchKeywords: "irrigation subsidy pmksy drip sprinkler solar water pump kusum assam",
    verificationStatus: "verified",
    clientConfirmationStatus: "confirmed",
    sourceReferences: ["https://diragri.assam.gov.in/", "https://agriwelfare.gov.in/"],
    lastVerifiedDate: "2026-12-13",
    is_active: true,
  },
  {
    id: 726,
    slug: "agricultural-subsidy-status",
    name: "Agricultural Subsidy Application Status Assistance",
    shortTitle: "Subsidy Status",
    categoryCode: "agriculture",
    categoryName: "Agriculture & Farmer Support",
    subCategory: "agricultural_subsidies",
    subCategoryLabel: "Agricultural Subsidies",
    iconKey: "status",
    serviceType: "Application Status Check",
    schemeName: "DBT Agriculture",
    description:
      "Tracking status of farm equipment subsidies, mechanization allotments, and DBT subsidy release from official government portals.",
    purpose:
      "To check whether a submitted subsidy application has been approved, selected in departmental lottery, or disbursed to the beneficiary bank account.",
    officialAuthority: "Directorate of Agriculture, Assam / DBT Agriculture Portal",
    geographicalApplicability: "All Districts of Assam",
    schemeAvailabilityStatus: "Currently Available",
    eligibility: [
      "Farmers who have submitted subsidy applications for machinery or irrigation.",
    ],
    preparationRequirements: [
      "Subsidy Application Number or Aadhaar Number",
    ],
    preparationSummary: "Application reference number or Aadhaar number.",
    assistanceSteps: [
      "Open the DBT Agriculture / Farmech status tracking portal.",
      "Enter application reference number.",
      "Verify verification status: Departmental Scrutiny, Physical Inspection, Sanction Order, or DBT Released.",
      "Print updated tracking statement.",
    ],
    charges: {
      officialFee: "Free",
      storeAssistanceCharge: "₹30.00",
      notes: "Online lookup and status printout.",
    },
    pricingVerificationStatus: "confirmed",
    processingTime: "Instant portal retrieval (3 to 5 minutes)",
    officialPortalRef: {
      label: "Farm Machinery Portal",
      url: "https://farmech.dac.gov.in/",
      authority: "DA&FW, Government of India",
    },
    safetyNotice: AGRICULTURE_SAFETY_NOTICE,
    faqs: [
      {
        question: "How is subsidy disbursed to the farmer?",
        answer:
          "Subsidies are credited directly to the beneficiary's Aadhaar-seeded bank account through Direct Benefit Transfer (DBT) upon physical machine verification.",
      },
    ],
    relatedServiceSlugs: [
      "agricultural-equipment-subsidy",
      "farm-mechanization-assistance",
      "irrigation-subsidy-guidance",
    ],
    searchKeywords: "agricultural subsidy status track dbt mechanization sanction assam",
    verificationStatus: "verified",
    clientConfirmationStatus: "confirmed",
    sourceReferences: ["https://farmech.dac.gov.in/"],
    lastVerifiedDate: "2026-12-13",
    is_active: true,
  },

  // ==========================================
  // 7. SOIL & CROP SUPPORT
  // ==========================================
  {
    id: 727,
    slug: "soil-health-card",
    name: "Soil Health Card Assistance",
    shortTitle: "Soil Health Card",
    categoryCode: "agriculture",
    categoryName: "Agriculture & Farmer Support",
    subCategory: "soil_crop_support",
    subCategoryLabel: "Soil & Crop Support",
    iconKey: "soil",
    serviceType: "Portal Retrieval & Advisory Printing",
    schemeName: "Soil Health Card Scheme",
    description:
      "Assistance in searching, retrieving, and printing official Soil Health Cards containing nutrient status and crop fertilizer recommendations.",
    purpose:
      "To help farmers obtain customized crop-wise fertilizer dosage and nutrient management recommendations based on official soil lab test results.",
    officialAuthority: "Department of Agriculture & Farmers Welfare, GoI / Directorate of Agriculture, Assam",
    geographicalApplicability: "All Agricultural Districts of Assam",
    schemeAvailabilityStatus: "Currently Available",
    eligibility: [
      "Farmers whose soil sample has been collected and analyzed by district soil testing laboratories in Assam.",
    ],
    schemeBenefits: [
      "Customized fertilizer dosage recommendations (Nitrogen, Phosphorus, Potassium, micronutrients) reducing excess fertilizer costs and boosting crop yield.",
    ],
    preparationRequirements: [
      "State (Assam)",
      "District, Sub-District, Village name",
      "Farmer Name or Grid Sample Number (if known)",
    ],
    preparationSummary: "District, Village name, and Farmer Name or Sample Number.",
    assistanceSteps: [
      "Access the national Soil Health Card portal (soilhealth.dac.gov.in).",
      "Filter by State: Assam, District, Sub-District, and Village.",
      "Search for the farmer's name or soil sample code.",
      "Download the complete 12-parameter Soil Health Card report.",
      "Print high-clarity Soil Health Card for the farmer.",
    ],
    charges: {
      officialFee: "Free on official government portal",
      storeAssistanceCharge: "₹30.00",
      notes: "Portal retrieval and printed card report.",
    },
    pricingVerificationStatus: "confirmed",
    processingTime: "Instant portal retrieval (3 to 5 minutes)",
    officialPortalRef: {
      label: "Soil Health Card Portal",
      url: "https://soilhealth.dac.gov.in/",
      authority: "Department of Agriculture & Farmers Welfare, GoI",
    },
    safetyNotice: AGRICULTURE_SAFETY_NOTICE,
    faqs: [
      {
        question: "What parameters are tested in a Soil Health Card?",
        answer:
          "It tests 12 parameters: N, P, K (macronutrients); S (secondary nutrient); Zn, Fe, Cu, Mn, Bo (micronutrients); and pH, EC, OC (physical parameters).",
      },
    ],
    relatedServiceSlugs: [
      "soil-testing-information",
      "crop-advisory-information",
      "jamabandi-download",
    ],
    searchKeywords: "soil health card download nutrient status fertilizer advisory assam dac",
    canonicalRoute: "/services/agriculture/soil-health-card/",
    verificationStatus: "verified",
    clientConfirmationStatus: "confirmed",
    sourceReferences: ["https://soilhealth.dac.gov.in/"],
    lastVerifiedDate: "2026-12-13",
    is_active: true,
  },
  {
    id: 728,
    slug: "soil-testing-information",
    name: "Soil Testing Information",
    shortTitle: "Soil Testing Guide",
    categoryCode: "agriculture",
    categoryName: "Agriculture & Farmer Support",
    subCategory: "soil_crop_support",
    subCategoryLabel: "Soil & Crop Support",
    iconKey: "soil",
    serviceType: "Advisory Guidance",
    schemeName: "Soil Testing Services",
    description:
      "Information on proper soil sample collection methodology, nearest government soil testing laboratories, and Krishi Vigyan Kendra (KVK) facilities.",
    purpose:
      "To guide farmers on scientifically collecting field soil samples and submitting them to government laboratories for accurate testing.",
    officialAuthority: "District Soil Testing Laboratories, Directorate of Agriculture, Assam",
    geographicalApplicability: "All Districts of Assam",
    schemeAvailabilityStatus: "Currently Available",
    eligibility: [
      "Farmers seeking laboratory analysis of soil fertility and acidity/pH levels.",
    ],
    preparationRequirements: [
      "Field location, crop history, and acreage information",
    ],
    preparationSummary: "Information on field crop history and sampling points.",
    assistanceSteps: [
      "Explain scientific 'V-shape' soil sampling technique across field grids.",
      "Provide instructions for composite mixing, shade drying, and labelling.",
      "Provide contact details and locations of the nearest District Soil Testing Lab or KVK.",
      "Print official soil testing submission form.",
    ],
    charges: {
      officialFee: "Nominal testing fee or free under government campaigns",
      storeAssistanceCharge: "₹30.00",
      notes: "Methodology guidance and submission form printout.",
    },
    pricingVerificationStatus: "confirmed",
    processingTime: "Informational guidance; laboratory processing 7 to 15 days",
    officialPortalRef: {
      label: "Soil Health Card Portal",
      url: "https://soilhealth.dac.gov.in/",
      authority: "DA&FW, Government of India",
    },
    safetyNotice: AGRICULTURE_SAFETY_NOTICE,
    faqs: [
      {
        question: "How deep should soil samples be collected?",
        answer:
          "For field crops (like paddy or mustard), sample to a depth of 15 cm (0 to 6 inches). For deep-rooted horticultural crops, sample to 30 cm.",
      },
    ],
    relatedServiceSlugs: [
      "soil-health-card",
      "crop-advisory-information",
      "agricultural-market-prices",
    ],
    searchKeywords: "soil testing information laboratory sample collection kvk assam ph acidity",
    verificationStatus: "verified",
    clientConfirmationStatus: "confirmed",
    sourceReferences: ["https://soilhealth.dac.gov.in/", "Directorate of Agriculture, Assam"],
    lastVerifiedDate: "2026-12-13",
    is_active: true,
  },
  {
    id: 729,
    slug: "crop-advisory-information",
    name: "Crop Advisory Information",
    shortTitle: "Crop Advisory",
    categoryCode: "agriculture",
    categoryName: "Agriculture & Farmer Support",
    subCategory: "soil_crop_support",
    subCategoryLabel: "Soil & Crop Support",
    iconKey: "sprout",
    serviceType: "Agro-Meteorological Advisory",
    schemeName: "Gramin Krishi Mausam Sewa (GKMS) / AAU Advisory",
    description:
      "Assistance in accessing verified weekly agro-meteorological advisory bulletins and seasonal crop cultivation guides issued by Assam Agricultural University.",
    purpose:
      "To provide farmers with official, science-backed weather advisories and pest alerts for major crops in Assam without unverified treatments.",
    officialAuthority: "Assam Agricultural University (AAU, Jorhat) & IMD",
    geographicalApplicability: "Agro-Climatic Zones of Assam (Brahmaputra & Barak Valleys)",
    schemeAvailabilityStatus: "Currently Available",
    eligibility: [
      "Farmers growing paddy (Sali/Boro), mustard, jute, tea, pulses, or winter vegetables in Assam.",
    ],
    preparationRequirements: [
      "District name and target crop",
    ],
    preparationSummary: "District and specific crop type.",
    assistanceSteps: [
      "Locate the current bi-weekly district agro-advisory bulletin from AAU / IMD.",
      "Review weather forecast and specific crop advisory for the upcoming 5 days.",
      "Print verified advisory sheet highlighting recommended sowing, fertilizer, or drainage steps.",
    ],
    charges: {
      officialFee: "Free official advisories",
      storeAssistanceCharge: "₹20.00",
      notes: "Bulletin retrieval and printed advisory summary.",
    },
    pricingVerificationStatus: "confirmed",
    processingTime: "Instant retrieval (2 to 4 minutes)",
    officialPortalRef: {
      label: "Directorate of Agriculture, Assam",
      url: "https://diragri.assam.gov.in/",
      authority: "Government of Assam",
    },
    safetyNotice:
      "Advisories are retrieved directly from official scientific bulletins (AAU/IMD). User Store does not invent crop diagnoses or chemical treatment recommendations.",
    faqs: [
      {
        question: "Who prepares the official crop advisories for Assam?",
        answer:
          "Advisories are prepared by agricultural scientists at Assam Agricultural University (AAU) in collaboration with the India Meteorological Department (IMD).",
      },
    ],
    relatedServiceSlugs: [
      "soil-health-card",
      "agricultural-market-prices",
      "pmfby-registration",
    ],
    searchKeywords: "crop advisory information weather bulletin assam agricultural university sali boro paddy",
    verificationStatus: "verified",
    clientConfirmationStatus: "confirmed",
    sourceReferences: ["https://diragri.assam.gov.in/"],
    lastVerifiedDate: "2026-12-13",
    is_active: true,
  },
  {
    id: 730,
    slug: "agricultural-market-prices",
    name: "Agricultural Market Price Information",
    shortTitle: "Mandi Prices (Agmarknet)",
    categoryCode: "agriculture",
    categoryName: "Agriculture & Farmer Support",
    subCategory: "soil_crop_support",
    subCategoryLabel: "Soil & Crop Support",
    iconKey: "status",
    serviceType: "Market Intelligence",
    schemeName: "Agmarknet (Agricultural Marketing Information Network)",
    description:
      "Assistance in checking official daily wholesale market prices and arrivals for agricultural commodities across Assam Regulated Market Committees (RMCs).",
    purpose:
      "To provide farmers with transparent, government-verified mandi prices (minimum, maximum, modal) to help them make informed crop selling decisions.",
    officialAuthority: "Directorate of Marketing & Inspection (DMI), Ministry of Agriculture",
    geographicalApplicability: "Assam Regulated Markets (Pamohi, Darrang, Nagaon, Golaghat, etc.)",
    schemeAvailabilityStatus: "Currently Available",
    eligibility: [
      "Farmers, traders, and rural producers seeking official commodity price trends.",
    ],
    preparationRequirements: [
      "Commodity name (e.g. Paddy, Mustard, Potato, Jute)",
      "Target market / district in Assam",
    ],
    preparationSummary: "Commodity name and preferred market in Assam.",
    assistanceSteps: [
      "Access the national Agmarknet portal (agmarknet.gov.in).",
      "Filter by State: Assam, select target market yard and commodity.",
      "Retrieve the daily arrival report and modal wholesale price per quintal.",
      "Print market price report clearly indicating data source and date of reporting.",
    ],
    charges: {
      officialFee: "Free on official portal",
      storeAssistanceCharge: "₹20.00",
      notes: "Online lookup and printed market price bulletin.",
    },
    pricingVerificationStatus: "confirmed",
    processingTime: "Instant portal retrieval (2 to 4 minutes)",
    officialPortalRef: {
      label: "Agmarknet Agricultural Marketing Portal",
      url: "https://agmarknet.gov.in/",
      authority: "Directorate of Marketing & Inspection, Ministry of Agriculture",
    },
    safetyNotice:
      "Market price reports reflect official daily wholesale prices reported on Agmarknet by respective market committees. User Store does not guarantee commercial purchase prices.",
    faqs: [
      {
        question: "What is Agmarknet?",
        answer:
          "Agmarknet is the central government portal tracking daily arrivals and prices of agricultural commodities across hundreds of regulated wholesale markets throughout India.",
      },
    ],
    relatedServiceSlugs: [
      "crop-advisory-information",
      "soil-health-card",
      "kisan-credit-card",
    ],
    searchKeywords: "agricultural market price mandi prices agmarknet wholesale paddy mustard potato assam",
    verificationStatus: "verified",
    clientConfirmationStatus: "confirmed",
    sourceReferences: ["https://agmarknet.gov.in/"],
    lastVerifiedDate: "2026-12-13",
    is_active: true,
  },

  // ==========================================
  // 8. ASSAM FARMER WELFARE SCHEMES
  // ==========================================
  {
    id: 731,
    slug: "assam-agricultural-welfare-scheme",
    name: "Assam Agricultural Welfare Scheme Guidance",
    shortTitle: "Assam Welfare Schemes",
    categoryCode: "agriculture",
    categoryName: "Agriculture & Farmer Support",
    subCategory: "assam_farmer_welfare",
    subCategoryLabel: "Assam Farmer Schemes",
    iconKey: "welfare",
    serviceType: "State Welfare Guidance",
    schemeName: "Assam State Farmer Welfare Policies",
    description:
      "Information and form guidance for state-specific agricultural welfare programmes announced by the Government of Assam.",
    purpose:
      "To guide local farming families on state budget incentives, input support schemes, and agricultural welfare provisions in Assam.",
    officialAuthority: "Agriculture Department, Government of Assam",
    geographicalApplicability: "All Districts of Assam",
    schemeAvailabilityStatus: "Currently Available",
    eligibility: [
      "Permanent residents of Assam owning or cultivating agricultural land in the state.",
    ],
    preparationRequirements: [
      "Assam Land Jamabandi copy",
      "Aadhaar Card / Voter ID",
      "Bank Passbook copy",
    ],
    preparationSummary: "Jamabandi copy, Aadhaar card, and bank passbook.",
    assistanceSteps: [
      "Verify active state welfare scheme circulars from the Directorate of Agriculture.",
      "Review eligibility terms (land area thresholds, resident criteria).",
      "Assist in preparing state application forms and organizing required enclosures.",
      "Print completed application portfolio for submission.",
    ],
    charges: {
      officialFee: "Free",
      storeAssistanceCharge: "₹40.00",
      notes: "Document preparation and application printout.",
    },
    pricingVerificationStatus: "confirmed",
    processingTime: "Dependent on annual scheme notification window",
    officialPortalRef: {
      label: "Directorate of Agriculture, Assam",
      url: "https://diragri.assam.gov.in/",
      authority: "Government of Assam",
    },
    safetyNotice: AGRICULTURE_SAFETY_NOTICE,
    faqs: [
      {
        question: "How do I know if an Assam state scheme is currently open?",
        answer:
          "We check the official Directorate of Agriculture notices and circulars to verify whether applications are currently being accepted.",
      },
    ],
    relatedServiceSlugs: [
      "assam-agri-dept-schemes",
      "farmer-training-programmes",
      "assam-farmer-subsidy-schemes",
    ],
    searchKeywords: "assam agricultural welfare scheme farmer assistance state government diragri",
    verificationStatus: "verified",
    clientConfirmationStatus: "confirmed",
    sourceReferences: ["https://diragri.assam.gov.in/"],
    lastVerifiedDate: "2026-12-13",
    is_active: true,
  },
  {
    id: 732,
    slug: "assam-agri-dept-schemes",
    name: "State Agricultural Department Scheme Assistance",
    shortTitle: "Agri Dept Schemes",
    categoryCode: "agriculture",
    categoryName: "Agriculture & Farmer Support",
    subCategory: "assam_farmer_welfare",
    subCategoryLabel: "Assam Farmer Schemes",
    iconKey: "sprout",
    serviceType: "Departmental Programme Assistance",
    schemeName: "Assam Agriculture Department Extension Programmes",
    description:
      "Assistance with accessing departmental seed distribution, mini-kits, bio-fertilizer incentives, and flood recovery agricultural relief in Assam.",
    purpose:
      "To help farmers submit required applications for departmental seed distribution and agricultural rehabilitation programmes following floods.",
    officialAuthority: "Directorate of Agriculture, Assam",
    geographicalApplicability: "All Districts of Assam",
    schemeAvailabilityStatus: "Currently Available",
    eligibility: [
      "Resident farmers in affected agricultural blocks or departmental demonstration villages.",
    ],
    preparationRequirements: [
      "Land Jamabandi copy",
      "Aadhaar Card",
      "Bank Account details",
    ],
    preparationSummary: "Jamabandi, Aadhaar, and bank account passbook.",
    assistanceSteps: [
      "Check active departmental circulars for seasonal seed/fertilizer distribution.",
      "Verify farmer eligibility against scheme guidelines.",
      "Prepare application form addressed to the local Agriculture Development Officer (ADO).",
      "Photocopy and organize application packet.",
    ],
    charges: {
      officialFee: "Free",
      storeAssistanceCharge: "₹40.00",
      notes: "Application typing, checklist audit, and printout.",
    },
    pricingVerificationStatus: "confirmed",
    processingTime: "Dependent on seasonal departmental distribution drives",
    officialPortalRef: {
      label: "Directorate of Agriculture, Assam",
      url: "https://diragri.assam.gov.in/",
      authority: "Government of Assam",
    },
    safetyNotice: AGRICULTURE_SAFETY_NOTICE,
    faqs: [
      {
        question: "Does the agriculture department provide free seeds in Assam?",
        answer:
          "Yes. During seasonal Kharif/Rabi campaigns and flood rehabilitation drives, subsidized or free high-yield seed mini-kits are distributed through district offices.",
      },
    ],
    relatedServiceSlugs: [
      "assam-agricultural-welfare-scheme",
      "farmer-training-programmes",
      "assam-farmer-subsidy-schemes",
    ],
    searchKeywords: "assam agri dept schemes seed distribution mini kits flood relief fertilizer",
    verificationStatus: "verified",
    clientConfirmationStatus: "confirmed",
    sourceReferences: ["https://diragri.assam.gov.in/"],
    lastVerifiedDate: "2026-12-13",
    is_active: true,
  },
  {
    id: 733,
    slug: "farmer-training-programmes",
    name: "Farmer Training Programme Information",
    shortTitle: "Farmer Training",
    categoryCode: "agriculture",
    categoryName: "Agriculture & Farmer Support",
    subCategory: "assam_farmer_welfare",
    subCategoryLabel: "Assam Farmer Schemes",
    iconKey: "sprout",
    serviceType: "Capacity Building Information",
    schemeName: "ATMA & KVK Training Programmes",
    description:
      "Information on upcoming farmer training courses in modern agriculture, mushroom cultivation, organic farming, and farm machinery operation.",
    purpose:
      "To connect local farmers with free government training programmes conducted by ATMA and Krishi Vigyan Kendras across Assam.",
    officialAuthority: "Agriculture Technology Management Agency (ATMA) & KVKs, Assam",
    geographicalApplicability: "All Districts of Assam",
    schemeAvailabilityStatus: "Currently Available",
    eligibility: [
      "Youth, women, and practicing farmers interested in skill development and scientific farming.",
    ],
    preparationRequirements: [
      "Farmer contact details, acreage, and training interest area",
    ],
    preparationSummary: "Contact details and farming interest area.",
    assistanceSteps: [
      "Check upcoming training schedules from ATMA district offices and KVKs.",
      "Explain course eligibility, duration, and stipends (where offered).",
      "Assist with registration form preparation and nomination requests.",
      "Print course overview and contact sheet.",
    ],
    charges: {
      officialFee: "Free (government-sponsored capacity building)",
      storeAssistanceCharge: "₹20.00",
      notes: "Information compilation and registration form printout.",
    },
    pricingVerificationStatus: "confirmed",
    processingTime: "Ongoing / scheduled batches per district",
    officialPortalRef: {
      label: "Directorate of Agriculture, Assam",
      url: "https://diragri.assam.gov.in/",
      authority: "Government of Assam",
    },
    safetyNotice: AGRICULTURE_SAFETY_NOTICE,
    faqs: [
      {
        question: "Are government farmer training programmes free in Assam?",
        answer:
          "Yes. Training programmes conducted under ATMA and KVKs are fully government-funded and free for participating farmers.",
      },
    ],
    relatedServiceSlugs: [
      "assam-agricultural-welfare-scheme",
      "assam-agri-dept-schemes",
      "assam-farmer-subsidy-schemes",
    ],
    searchKeywords: "farmer training programmes atma kvk organic farming mushroom assam skills",
    verificationStatus: "verified",
    clientConfirmationStatus: "confirmed",
    sourceReferences: ["https://diragri.assam.gov.in/"],
    lastVerifiedDate: "2026-12-13",
    is_active: true,
  },
  {
    id: 734,
    slug: "assam-farmer-subsidy-schemes",
    name: "Assam Farmer Subsidy Scheme Assistance",
    shortTitle: "State Farmer Subsidies",
    categoryCode: "agriculture",
    categoryName: "Agriculture & Farmer Support",
    subCategory: "assam_farmer_welfare",
    subCategoryLabel: "Assam Farmer Schemes",
    iconKey: "tractor",
    serviceType: "Subsidy Guidance & Form Support",
    schemeName: "Assam Agri-Marketing & Input Subsidy Initiatives",
    description:
      "Assistance with state subsidy schemes for agricultural inputs, horticulture, solar irrigation, and post-harvest storage facilities in Assam.",
    purpose:
      "To help farmers compile verified application packages for state-funded agricultural subsidies and marketing board incentives.",
    officialAuthority: "Directorate of Agriculture & Assam State Agricultural Marketing Board",
    geographicalApplicability: "All Districts of Assam",
    schemeAvailabilityStatus: "Seasonally Available",
    eligibility: [
      "Eligible farming families and rural producers with verified landholdings in Assam.",
    ],
    preparationRequirements: [
      "Assam Land Jamabandi copy",
      "Aadhaar Card",
      "Bank Passbook copy",
    ],
    preparationSummary: "Jamabandi copy, Aadhaar, and bank passbook.",
    assistanceSteps: [
      "Identify active state subsidy schemes and quotas.",
      "Check applicant eligibility and required documentation.",
      "Complete departmental application forms and format attachments.",
      "Print application dossier for submission to the district nodal officer.",
    ],
    charges: {
      officialFee: "Free",
      storeAssistanceCharge: "₹40.00",
      notes: "Document preparation and printing.",
    },
    pricingVerificationStatus: "confirmed",
    processingTime: "Seasonal notification window",
    officialPortalRef: {
      label: "Directorate of Agriculture, Assam",
      url: "https://diragri.assam.gov.in/",
      authority: "Government of Assam",
    },
    safetyNotice: AGRICULTURE_SAFETY_NOTICE,
    faqs: [
      {
        question: "How do I apply for state agricultural subsidies in Assam?",
        answer:
          "Applications are submitted online or at the Sub-Divisional Agriculture Office during official notification windows with verified Jamabandi and identity documents.",
      },
    ],
    relatedServiceSlugs: [
      "assam-agricultural-welfare-scheme",
      "assam-agri-dept-schemes",
      "agricultural-equipment-subsidy",
    ],
    searchKeywords: "assam farmer subsidy schemes marketing board input incentive solar storage",
    verificationStatus: "verified",
    clientConfirmationStatus: "confirmed",
    sourceReferences: ["https://diragri.assam.gov.in/"],
    lastVerifiedDate: "2026-12-13",
    is_active: true,
  },

  // ==========================================
  // UNCONFIRMED DRAFTS (Preserved strictly as is_active: false)
  // ==========================================
  {
    id: 790,
    slug: "direct-agricultural-loan-disbursement",
    name: "Direct Agricultural Loan Disbursement",
    shortTitle: "Direct Loan Disbursement",
    categoryCode: "agriculture",
    categoryName: "Agriculture & Farmer Support",
    subCategory: "agricultural_finance",
    subCategoryLabel: "Agricultural Finance",
    iconKey: "bank",
    serviceType: "Financial Processing",
    description:
      "Unconfirmed draft: Direct online processing and instant disbursement of agricultural loans without bank branch sanction.",
    purpose:
      "Draft proposal requiring official banking authorization and lending licenses.",
    officialAuthority: "Commercial Banks & RBI",
    geographicalApplicability: "Assam",
    schemeAvailabilityStatus: "Under Verification",
    eligibility: ["Restricted proposal."],
    preparationRequirements: ["Bank credentials."],
    preparationSummary: "Unpublished draft.",
    assistanceSteps: ["Not operational."],
    charges: {
      officialFee: "N/A",
      storeAssistanceCharge: STORE_PRICING_FALLBACK,
    },
    pricingVerificationStatus: "unconfirmed",
    processingTime: "Not applicable",
    faqs: [],
    relatedServiceSlugs: ["kisan-credit-card"],
    searchKeywords: "loan disbursement instant finance draft",
    verificationStatus: "pending_client_confirmation",
    clientConfirmationStatus: "proposed_draft",
    sourceReferences: [],
    lastVerifiedDate: "2026-12-13",
    is_active: false,
  },
  {
    id: 791,
    slug: "instant-crop-compensation-guarantee",
    name: "Instant Crop Compensation Guarantee",
    shortTitle: "Compensation Guarantee",
    categoryCode: "agriculture",
    categoryName: "Agriculture & Farmer Support",
    subCategory: "crop_insurance",
    subCategoryLabel: "Crop Insurance",
    iconKey: "insurance",
    serviceType: "Financial Guarantee",
    description:
      "Unconfirmed draft: Independent guarantee of crop loss financial compensation payouts.",
    purpose:
      "Draft proposal requiring statutory insurance underwriting authorization.",
    officialAuthority: "Insurance Companies & PMFBY",
    geographicalApplicability: "Assam",
    schemeAvailabilityStatus: "Under Verification",
    eligibility: ["Restricted proposal."],
    preparationRequirements: ["Damage assessment."],
    preparationSummary: "Unpublished draft.",
    assistanceSteps: ["Not operational."],
    charges: {
      officialFee: "N/A",
      storeAssistanceCharge: STORE_PRICING_FALLBACK,
    },
    pricingVerificationStatus: "unconfirmed",
    processingTime: "Not applicable",
    faqs: [],
    relatedServiceSlugs: ["pmfby-registration"],
    searchKeywords: "crop compensation instant payout guarantee draft",
    verificationStatus: "pending_client_confirmation",
    clientConfirmationStatus: "proposed_draft",
    sourceReferences: [],
    lastVerifiedDate: "2026-12-13",
    is_active: false,
  },
  {
    id: 792,
    slug: "automated-farmer-id-generation",
    name: "Automated Farmer ID Self-Generation",
    shortTitle: "Farmer ID Generation",
    categoryCode: "agriculture",
    categoryName: "Agriculture & Farmer Support",
    subCategory: "farmer_registration",
    subCategoryLabel: "Farmer Registration",
    iconKey: "kisan",
    serviceType: "Automated Identity Generation",
    description:
      "Unconfirmed draft: Automated direct generation of AgriStack Farmer IDs without departmental nodal officer authentication.",
    purpose:
      "Draft proposal requiring official AgriStack API gateway integration.",
    officialAuthority: "DA&FW / AgriStack",
    geographicalApplicability: "Assam",
    schemeAvailabilityStatus: "Under Verification",
    eligibility: ["Restricted proposal."],
    preparationRequirements: ["Biometric credentials."],
    preparationSummary: "Unpublished draft.",
    assistanceSteps: ["Not operational."],
    charges: {
      officialFee: "N/A",
      storeAssistanceCharge: STORE_PRICING_FALLBACK,
    },
    pricingVerificationStatus: "unconfirmed",
    processingTime: "Not applicable",
    faqs: [],
    relatedServiceSlugs: ["farmer-id-registration"],
    searchKeywords: "automated farmer id direct generation draft",
    verificationStatus: "pending_client_confirmation",
    clientConfirmationStatus: "proposed_draft",
    sourceReferences: [],
    lastVerifiedDate: "2026-12-13",
    is_active: false,
  },
];

export function getActiveAgricultureServices(): AgricultureServiceDetail[] {
  return agricultureServicesList.filter((service) => service.is_active);
}

export function getAgricultureServiceBySlug(
  slug: string,
): AgricultureServiceDetail | undefined {
  if (!slug) return undefined;
  const normalized = slug.trim().toLowerCase();
  // Support canonical alias for pm-kisan-new-registration -> pm-kisan-registration
  if (normalized === "pm-kisan-new-registration") {
    return agricultureServicesList.find(
      (s) => s.is_active && s.slug === "pm-kisan-registration",
    );
  }
  return agricultureServicesList.find(
    (service) => service.is_active && service.slug.toLowerCase() === normalized,
  );
}

export function getRelatedAgricultureServices(
  currentService: AgricultureServiceDetail,
  limit = 3,
): AgricultureServiceDetail[] {
  const active = getActiveAgricultureServices();
  const directMatches = currentService.relatedServiceSlugs
    .map((slug) => active.find((s) => s.slug === slug))
    .filter(
      (s): s is AgricultureServiceDetail =>
        s !== undefined && s.slug !== currentService.slug,
    );

  const sameSubCategory = active.filter(
    (s) =>
      s.subCategory === currentService.subCategory &&
      s.slug !== currentService.slug &&
      !directMatches.some((d) => d.slug === s.slug),
  );

  const fallback = active.filter(
    (s) =>
      s.slug !== currentService.slug &&
      !directMatches.some((d) => d.slug === s.slug) &&
      !sameSubCategory.some((c) => c.slug === s.slug),
  );

  return [...directMatches, ...sameSubCategory, ...fallback].slice(0, limit);
}

export function filterAgricultureServices(
  subCategoryCode: string,
  searchQuery: string,
): AgricultureServiceDetail[] {
  let list = getActiveAgricultureServices();

  const code = (subCategoryCode || "").trim().toLowerCase();
  if (code) {
    list = list.filter((s) => s.subCategory.toLowerCase() === code);
  }

  const query = (searchQuery || "").trim().toLowerCase();
  if (query) {
    const qTokens = query.split(/\s+/).filter(Boolean);
    list = list.filter((s) => {
      const haystack = [
        s.name,
        s.shortTitle,
        s.description,
        s.purpose,
        s.preparationSummary,
        s.searchKeywords,
        s.officialAuthority,
        s.subCategoryLabel,
        s.schemeName || "",
      ]
        .join(" ")
        .toLowerCase();

      return qTokens.every((token) => haystack.includes(token));
    });
  }

  return list;
}
