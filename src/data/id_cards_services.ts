import {
  STORE_PRICING_FALLBACK,
  ServiceFaqItem,
  ServiceFeeStructure,
  ServicePortalReference,
  ServiceVerificationStatus,
} from "./csc_services.js";

export type IdCardsSubCategoryCode =
  | "pan_cards"
  | "voter_id"
  | "aadhaar_ids";

export interface DocumentChecklistItem {
  label: string;
  requirement: "mandatory" | "conditional";
}

export interface IdCardsServiceDetail {
  id: number;
  slug: string;
  name: string;
  shortTitle: string;
  categoryCode: "id_cards";
  categoryName: string;
  subCategory: IdCardsSubCategoryCode;
  subCategoryLabel: string;
  iconKey:
    | "pan_card"
    | "voter_id"
    | "aadhaar"
    | "reprint"
    | "correction"
    | "status"
    | "id_generic";
  description: string;
  purpose: string;
  eligibility: string[];
  eligibilityNote: string;
  requiredDocuments: string[];
  documentChecklist: DocumentChecklistItem[];
  requiredDocumentsSummary: string;
  applicationSteps: string[];
  charges: ServiceFeeStructure;
  processingTime: string;
  processingNote: string;
  officialPortal: ServicePortalReference;
  secondaryPortal?: ServicePortalReference;
  faqs: ServiceFaqItem[];
  relatedServiceSlugs: string[];
  searchKeywords: string;
  verificationStatus: ServiceVerificationStatus;
  sourceReferences: string[];
  lastVerifiedDate: string;
  is_active: boolean;
}

export interface IdCardsSubCategoryOption {
  code: "" | IdCardsSubCategoryCode;
  label: string;
}

export const ID_CARDS_SUB_CATEGORIES: IdCardsSubCategoryOption[] = [
  { code: "", label: "All ID Services" },
  { code: "pan_cards", label: "PAN Card Services" },
  { code: "voter_id", label: "Voter ID Services" },
  { code: "aadhaar_ids", label: "Aadhaar & Other IDs" },
];

export const idCardsServicesList: IdCardsServiceDetail[] = [
  {
    id: 301,
    slug: "new-pan-card",
    name: "New PAN Card Application",
    shortTitle: "New PAN Card",
    categoryCode: "id_cards",
    categoryName: "PAN, Voter & ID Cards",
    subCategory: "pan_cards",
    subCategoryLabel: "PAN Card Services",
    iconKey: "pan_card",
    description:
      "Guided Form 49A preparation, Aadhaar e-KYC or document scanning, and online fee submission for a new Permanent Account Number (PAN) card via Protean (NSDL) or UTIITSL.",
    purpose:
      "Issues a unique 10-digit Permanent Account Number card essential for tax filing, banking, financial transactions, and official identity verification in India.",
    eligibility: [
      "Any Indian citizen, resident, or entity requiring a fresh Permanent Account Number under Income Tax Department guidelines.",
      "Must possess valid identity proof, address proof, and date of birth proof (such as Aadhaar Card).",
      "Minor applicants apply through a parent or legal guardian using guardian identity documents.",
    ],
    eligibilityNote:
      "Aadhaar-based e-KYC applications allow paperless instant PAN generation in many cases; document upload routing is available for signature/photo customization.",
    requiredDocuments: [
      "Aadhaar Card (serves as proof of identity, address, and date of birth)",
      "Passport-size photograph and scanned signature on white paper",
      "Valid mobile number and email address linked for OTP verification",
      "Proof of guardianship and minor birth certificate — required only for minor applicants",
    ],
    documentChecklist: [
      {
        label: "Aadhaar Card (serves as proof of identity, address, and date of birth)",
        requirement: "mandatory",
      },
      {
        label: "Passport-size photograph and clear scanned signature on white paper",
        requirement: "mandatory",
      },
      {
        label: "Active mobile number and email address for OTP verification",
        requirement: "mandatory",
      },
      {
        label: "Guardian identity proof and minor birth certificate (required if applicant is a minor)",
        requirement: "conditional",
      },
    ],
    requiredDocumentsSummary:
      "Aadhaar card, photo, signature, and active mobile number for OTP.",
    applicationSteps: [
      "Document preparation: Bring your Aadhaar card and verify your photo and signature details with User Store staff.",
      "Form 49A online entry: Staff complete the Form 49A application on Protean (NSDL) or UTIITSL portal with accurate demographic details.",
      "Government fee payment: Pay the official PAN processing fee online through the secure portal gateway.",
      "Aadhaar e-KYC / e-Sign: Complete biometric or OTP authentication to verify application details instantly without paper dispatch.",
      "Acknowledgment & tracking: Receive your 15-digit acknowledgement number to track printing and postal dispatch.",
    ],
    charges: {
      governmentFee:
        "Official government processing fee (~₹107 for Indian dispatch addresses including GST) payable on Protean/UTIITSL portal.",
      storeAssistanceCharge: STORE_PRICING_FALLBACK,
      notes: "Physical PAN cards are dispatched by Income Tax Department via India Post.",
    },
    processingTime:
      "e-PAN digital copy is typically issued within 1 to 3 working days; physical card delivery by post takes 7 to 15 working days.",
    processingNote:
      "Processing time depends on Income Tax Department verification and Protean/UTIITSL queue times.",
    officialPortal: {
      label: "Protean eGov PAN Application Portal",
      url: "https://onlineservices.proteantech.in/paam/endUserRegisterContact.html",
      authority: "Income Tax Department of India",
    },
    secondaryPortal: {
      label: "UTIITSL PAN Portal",
      url: "https://www.utiitsl.com/",
      authority: "Income Tax Department of India",
    },
    faqs: [
      {
        question: "Is Aadhaar mandatory for a new PAN card application?",
        answer:
          "Yes, quoting Aadhaar is mandatory for individuals applying for a PAN card under Income Tax regulations.",
      },
      {
        question: "Can I get a digital e-PAN before receiving the physical card?",
        answer:
          "Yes, once approved, a signed digital e-PAN PDF is sent to your registered email address.",
      },
      {
        question: "How does User Store help with PAN applications?",
        answer:
          "User Store assists with accurate Form 49A data entry, photo/signature cropping, e-KYC verification, and fee payment guidance.",
      },
    ],
    relatedServiceSlugs: [
      "pan-card-correction",
      "pan-card-reprint",
      "aadhaar-download-print",
    ],
    searchKeywords:
      "pan card new form 49a protean nsdl utiitsl income tax e-pan",
    verificationStatus: "verified",
    sourceReferences: [
      "https://www.incometax.gov.in/",
      "https://www.onlineservices.nsdl.com/",
    ],
    lastVerifiedDate: "2026-12-12",
    is_active: true,
  },
  {
    id: 302,
    slug: "pan-card-correction",
    name: "PAN Card Correction or Update",
    shortTitle: "PAN Correction",
    categoryCode: "id_cards",
    categoryName: "PAN, Voter & ID Cards",
    subCategory: "pan_cards",
    subCategoryLabel: "PAN Card Services",
    iconKey: "correction",
    description:
      "Assisted PAN data change request (CSF form) for updating name, date of birth, father's name, address, photo, or signature on your existing PAN card.",
    purpose:
      "Corrects discrepancies or updates personal particulars on your PAN records so they match your Aadhaar and official documents.",
    eligibility: [
      "Existing PAN card holders needing corrections in name, date of birth, spelling, parent's name, or contact address.",
      "Must provide valid supporting proof of the requested correction (such as Aadhaar, marriage certificate, or gazette notification).",
    ],
    eligibilityNote:
      "Changes must align with Aadhaar records or official legal documents to pass Income Tax validation.",
    requiredDocuments: [
      "Existing PAN card copy and PAN number",
      "Aadhaar Card or supporting document reflecting corrected details",
      "Passport-size photograph and scanned signature",
      "Marriage certificate or Gazette notification — required only for name change after marriage",
    ],
    documentChecklist: [
      {
        label: "Existing PAN card copy and PAN number",
        requirement: "mandatory",
      },
      {
        label: "Aadhaar Card or official document reflecting corrected details",
        requirement: "mandatory",
      },
      {
        label: "Passport-size photograph and scanned signature",
        requirement: "mandatory",
      },
      {
        label: "Marriage certificate / Gazette notification (required for name change after marriage)",
        requirement: "conditional",
      },
    ],
    requiredDocumentsSummary:
      "Existing PAN copy, Aadhaar/correction proof, photo, and signature.",
    applicationSteps: [
      "Document review: Bring your existing PAN card and supporting proof to User Store for discrepancy check.",
      "Online CSF submission: Staff file the Request for New PAN Card or/and Changes or Correction in PAN Data (CSF) form on Protean/UTIITSL.",
      "Fee payment & e-KYC: Pay the official correction fee and complete Aadhaar OTP or document-based e-Sign verification.",
      "Acknowledgement: Receive your acknowledgement slip to track updated card printing and dispatch.",
    ],
    charges: {
      governmentFee:
        "Official government correction fee (~₹107 for Indian dispatch) payable on portal gateway.",
      storeAssistanceCharge: STORE_PRICING_FALLBACK,
    },
    processingTime:
      "Typically 7 to 15 working days after successful verification and e-Sign.",
    processingNote:
      "Discrepancies between PAN and Aadhaar data may require physical document submission.",
    officialPortal: {
      label: "Protean eGov PAN Correction Portal",
      url: "https://onlineservices.proteantech.in/",
      authority: "Income Tax Department of India",
    },
    faqs: [
      {
        question: "Does my PAN number change when I make a correction?",
        answer:
          "No. Your 10-digit PAN number remains permanently identical; only the printed card details and database records are updated.",
      },
      {
        question: "What proofs are needed for name change after marriage?",
        answer:
          "A marriage certificate, joint photograph, or official gazette notification is required.",
      },
    ],
    relatedServiceSlugs: [
      "new-pan-card",
      "pan-card-reprint",
      "voter-id-correction",
    ],
    searchKeywords:
      "pan correction update name dob change csf form protean nsdl",
    verificationStatus: "verified",
    sourceReferences: ["https://www.incometax.gov.in/"],
    lastVerifiedDate: "2026-12-12",
    is_active: true,
  },
  {
    id: 303,
    slug: "pan-card-reprint",
    name: "PAN Card Reprint Assistance",
    shortTitle: "PAN Reprint",
    categoryCode: "id_cards",
    categoryName: "PAN, Voter & ID Cards",
    subCategory: "pan_cards",
    subCategoryLabel: "PAN Card Services",
    iconKey: "reprint",
    description:
      "Assisted online re-issue application for ordering a fresh physical PAN card when your original card is lost, damaged, or misplaced.",
    purpose:
      "Orders a duplicate physical PAN card delivered by post to your registered address without changing any demographic details.",
    eligibility: [
      "Existing PAN card holders whose records are active on Protean or UTIITSL databases.",
    ],
    eligibilityNote:
      "Requires PAN number, Aadhaar number, and registered mobile verification.",
    requiredDocuments: [
      "PAN Card number",
      "Aadhaar Card number and registered mobile for OTP",
    ],
    documentChecklist: [
      {
        label: "PAN Card number",
        requirement: "mandatory",
      },
      {
        label: "Aadhaar Card number and registered mobile for OTP verification",
        requirement: "mandatory",
      },
    ],
    requiredDocumentsSummary: "PAN number, Aadhaar number, and mobile OTP.",
    applicationSteps: [
      "Portal lookup: Enter PAN and Aadhaar details on the official reprint portal.",
      "OTP verification: Authenticate via registered mobile number OTP.",
      "Fee payment: Pay reprint postal charges online.",
      "Dispatch: Receive physical PAN card by post.",
    ],
    charges: {
      governmentFee:
        "Official reprint fee (~₹50 for Indian addresses including GST) payable online.",
      storeAssistanceCharge: STORE_PRICING_FALLBACK,
    },
    processingTime: "Typically 7 to 14 working days by India Post delivery.",
    processingNote: "Postal dispatch tracking number is provided upon processing.",
    officialPortal: {
      label: "Protean eGov PAN Reprint Portal",
      url: "https://onlineservices.proteantech.in/paam/ReprintPAN.html",
      authority: "Income Tax Department of India",
    },
    faqs: [
      {
        question: "When should I choose PAN Reprint instead of Correction?",
        answer:
          "Choose Reprint only if your card is lost or damaged and your details (name, photo, DOB) do not require any changes.",
      },
    ],
    relatedServiceSlugs: ["new-pan-card", "pan-card-correction"],
    searchKeywords: "pan reprint lost damaged duplicate card nsdl utiitsl",
    verificationStatus: "verified",
    sourceReferences: ["https://www.incometax.gov.in/"],
    lastVerifiedDate: "2026-12-12",
    is_active: true,
  },
  {
    id: 304,
    slug: "new-voter-id",
    name: "New Voter ID Registration",
    shortTitle: "New Voter ID",
    categoryCode: "id_cards",
    categoryName: "PAN, Voter & ID Cards",
    subCategory: "voter_id",
    subCategoryLabel: "Voter ID Services",
    iconKey: "voter_id",
    description:
      "Guided Form 6 submission on the National Voters' Service Portal (NVSP / Voter Service Portal) for new voter registration and EPIC card issuance.",
    purpose:
      "Registers eligible Indian citizens in the electoral roll and issues a Voter ID (EPIC) card for voting in parliamentary and assembly elections.",
    eligibility: [
      "Indian citizen who has attained the age of 18 years on the qualifying date (January 1, April 1, July 1, or October 1).",
      "Must be an ordinary resident in the polling area of the concerned assembly constituency.",
    ],
    eligibilityNote:
      "First-time electors must not be registered elsewhere in any other electoral roll.",
    requiredDocuments: [
      "Passport-size photograph",
      "Age proof (Birth Certificate, Aadhaar Card, PAN, or School/HSLC Certificate)",
      "Address proof (Aadhaar Card, Utility Bill, Bank Passbook, or Passport)",
      "Mobile number for OTP verification",
    ],
    documentChecklist: [
      {
        label: "Passport-size photograph",
        requirement: "mandatory",
      },
      {
        label: "Age proof (Birth Certificate, Aadhaar Card, PAN, or HSLC Admit Card)",
        requirement: "mandatory",
      },
      {
        label: "Address proof (Aadhaar Card, Utility Bill, or Bank Passbook)",
        requirement: "mandatory",
      },
      {
        label: "Mobile number for Voter Portal OTP verification",
        requirement: "mandatory",
      },
    ],
    requiredDocumentsSummary:
      "Photo, age proof, address proof (Aadhaar), and mobile for OTP.",
    applicationSteps: [
      "Document preparation: Bring photo, age proof, and address proof to User Store.",
      "Form 6 online filing: Staff submit Form 6 on the Voter Service Portal mapping your assembly constituency and polling booth.",
      "Booth Level Officer (BLO) verification: The local BLO may conduct field verification of your residence.",
      "Approval & EPIC generation: Upon electoral registration officer (ERO) approval, your Voter ID is generated and printed.",
    ],
    charges: {
      governmentFee: "₹0 official government fee for new Voter ID registration.",
      storeAssistanceCharge: STORE_PRICING_FALLBACK,
    },
    processingTime:
      "Typically 15 to 30 working days depending on BLO verification and ERO approval.",
    processingNote:
      "Physical EPIC card printing and distribution cycles vary by local election office schedule.",
    officialPortal: {
      label: "Voter Service Portal (ECI)",
      url: "https://voters.eci.gov.in/",
      authority: "Election Commission of India",
    },
    secondaryPortal: {
      label: "National Voters' Service Portal (NVSP)",
      url: "https://www.nvsp.in/",
      authority: "Election Commission of India",
    },
    faqs: [
      {
        question: "Who is eligible to register for a new Voter ID?",
        answer:
          "Any Indian citizen aged 18 years or above residing in the constituency can register using Form 6.",
      },
      {
        question: "Is physical verification required by the BLO?",
        answer:
          "An electoral officer or BLO may visit your residence to verify your ordinary residence before final approval.",
      },
    ],
    relatedServiceSlugs: [
      "voter-id-correction",
      "voter-id-address-change",
      "e-epic-download",
    ],
    searchKeywords: "voter id new registration form 6 nvsp voters eci epic",
    verificationStatus: "verified",
    sourceReferences: ["https://voters.eci.gov.in/", "https://www.eci.gov.in/"],
    lastVerifiedDate: "2026-12-12",
    is_active: true,
  },
  {
    id: 305,
    slug: "voter-id-correction",
    name: "Voter ID Correction",
    shortTitle: "Voter Correction",
    categoryCode: "id_cards",
    categoryName: "PAN, Voter & ID Cards",
    subCategory: "voter_id",
    subCategoryLabel: "Voter ID Services",
    iconKey: "correction",
    description:
      "Assisted Form 8 submission on the Voter Service Portal for correcting name, photograph, date of birth, age, gender, relative's name, or mobile number in your Voter ID.",
    purpose:
      "Corrects printing errors or mismatched demographic details in the electoral roll and EPIC card.",
    eligibility: [
      "Registered electors having an active EPIC number who need correction in printed personal particulars.",
    ],
    eligibilityNote:
      "Supporting official documents reflecting correct particulars are mandatory.",
    requiredDocuments: [
      "Existing Voter ID card number (EPIC number) or copy",
      "Supporting proof for correction (Aadhaar Card, Birth Certificate, or School Certificate)",
      "Passport-size photograph (if updating photo)",
    ],
    documentChecklist: [
      {
        label: "Existing Voter ID number (EPIC) or card copy",
        requirement: "mandatory",
      },
      {
        label: "Supporting document reflecting correct particulars (Aadhaar / Certificate)",
        requirement: "mandatory",
      },
      {
        label: "Recent passport-size photograph (mandatory if updating photo)",
        requirement: "conditional",
      },
    ],
    requiredDocumentsSummary:
      "EPIC number, supporting correction document, and photo if changing image.",
    applicationSteps: [
      "Lookup: Enter your EPIC number on the Voter Service Portal.",
      "Form 8 submission: Select correction of entries and upload supporting proof and photo.",
      "Review & ERO approval: Track application review by the Electoral Registration Officer.",
    ],
    charges: {
      governmentFee: "₹0 official portal application fee for corrections.",
      storeAssistanceCharge: STORE_PRICING_FALLBACK,
    },
    processingTime: "Typically 10 to 25 working days upon ERO verification.",
    processingNote: "Updated digital e-EPIC can be downloaded upon approval.",
    officialPortal: {
      label: "Voter Service Portal (ECI)",
      url: "https://voters.eci.gov.in/",
      authority: "Election Commission of India",
    },
    faqs: [
      {
        question: "Can I correct my spelling mistake on my Voter ID online?",
        answer:
          "Yes, Form 8 on the Voter Service Portal allows requesting corrections in name, DOB, and relatives' names.",
      },
    ],
    relatedServiceSlugs: [
      "new-voter-id",
      "voter-id-address-change",
      "e-epic-download",
    ],
    searchKeywords: "voter correction form 8 name change eci voters portal",
    verificationStatus: "verified",
    sourceReferences: ["https://voters.eci.gov.in/"],
    lastVerifiedDate: "2026-12-12",
    is_active: true,
  },
  {
    id: 306,
    slug: "voter-id-address-change",
    name: "Voter ID Address Change",
    shortTitle: "Voter Address Change",
    categoryCode: "id_cards",
    categoryName: "PAN, Voter & ID Cards",
    subCategory: "voter_id",
    subCategoryLabel: "Voter ID Services",
    iconKey: "voter_id",
    description:
      "Assisted Form 8 (Shifting of residence) application on the Voter Service Portal for updating your address within the same constituency or transferring to a new assembly constituency.",
    purpose:
      "Transfers your voter registration to your new residential address and updates your polling station.",
    eligibility: [
      "Registered voters who have shifted residence to a new house, locality, or constituency.",
    ],
    eligibilityNote: "Valid new address proof is required.",
    requiredDocuments: [
      "Existing Voter ID (EPIC) number",
      "New address proof (Aadhaar Card, Utility bill, Rent agreement, or Bank passbook)",
      "Passport-size photograph",
    ],
    documentChecklist: [
      {
        label: "Existing Voter ID (EPIC) number and card copy",
        requirement: "mandatory",
      },
      {
        label: "New address proof (Aadhaar Card, Utility Bill, or Passbook)",
        requirement: "mandatory",
      },
      {
        label: "Passport-size photograph",
        requirement: "mandatory",
      },
    ],
    requiredDocumentsSummary:
      "EPIC number, new address proof (Aadhaar), and photograph.",
    applicationSteps: [
      "Form 8 application: File shifting of residence on Voter Service Portal.",
      "Constituency mapping: Select new state, district, and assembly constituency.",
      "Verification & approval: ERO verifies new residence and updates electoral roll.",
    ],
    charges: {
      governmentFee: "₹0 official portal application fee.",
      storeAssistanceCharge: STORE_PRICING_FALLBACK,
    },
    processingTime: "Typically 15 to 30 working days.",
    processingNote:
      "Inter-constituency shifts involve deletion from old roll and inclusion in new roll.",
    officialPortal: {
      label: "Voter Service Portal (ECI)",
      url: "https://voters.eci.gov.in/",
      authority: "Election Commission of India",
    },
    faqs: [
      {
        question: "Can I shift my voter registration to a different city or state?",
        answer:
          "Yes, Form 8 handles both shifting within the same constituency and transfer to a new constituency.",
      },
    ],
    relatedServiceSlugs: ["new-voter-id", "voter-id-correction", "e-epic-download"],
    searchKeywords:
      "voter address change shifting residence form 8 eci voters portal",
    verificationStatus: "verified",
    sourceReferences: ["https://voters.eci.gov.in/"],
    lastVerifiedDate: "2026-12-12",
    is_active: true,
  },
  {
    id: 307,
    slug: "e-epic-download",
    name: "e-EPIC Download Assistance",
    shortTitle: "e-EPIC Download",
    categoryCode: "id_cards",
    categoryName: "PAN, Voter & ID Cards",
    subCategory: "voter_id",
    subCategoryLabel: "Voter ID Services",
    iconKey: "reprint",
    description:
      "Assisted digital Voter ID (e-EPIC) PDF download and high-resolution PVC/paper printing on the Voter Service Portal.",
    purpose:
      "Retrieves and prints the official secure digital e-EPIC PDF containing voter QR code verification.",
    eligibility: [
      "Registered electors having a valid EPIC number or Form reference number with mobile OTP access.",
    ],
    eligibilityNote:
      "e-EPIC is available for electors registered after November 2020 or verified electors.",
    requiredDocuments: [
      "EPIC Number or Form Reference Number",
      "Registered mobile number for OTP authentication",
    ],
    documentChecklist: [
      {
        label: "EPIC Number or Form Reference Number",
        requirement: "mandatory",
      },
      {
        label: "Registered mobile number for OTP verification",
        requirement: "mandatory",
      },
    ],
    requiredDocumentsSummary: "EPIC / Reference number and mobile OTP.",
    applicationSteps: [
      "Lookup: Enter EPIC number on Voter Service Portal.",
      "OTP authentication: Verify mobile OTP.",
      "Download & print: Download e-EPIC PDF and print card copy.",
    ],
    charges: {
      governmentFee: "₹0 official portal download fee.",
      storeAssistanceCharge: STORE_PRICING_FALLBACK,
    },
    processingTime: "Immediate digital download upon OTP verification.",
    processingNote: "e-EPIC is legally valid for voting and identity verification.",
    officialPortal: {
      label: "Voter Service Portal (ECI)",
      url: "https://voters.eci.gov.in/",
      authority: "Election Commission of India",
    },
    faqs: [
      {
        question: "Is e-EPIC valid as a legal identity proof?",
        answer:
          "Yes, e-EPIC is a portable digital version of the elector photo identity card accepted for voting and ID checks.",
      },
    ],
    relatedServiceSlugs: ["new-voter-id", "voter-id-correction"],
    searchKeywords: "e-epic download digital voter id pdf eci voters portal",
    verificationStatus: "verified",
    sourceReferences: ["https://voters.eci.gov.in/"],
    lastVerifiedDate: "2026-12-12",
    is_active: true,
  },
  {
    id: 308,
    slug: "aadhaar-download-print",
    name: "Aadhaar Download and Printing Assistance",
    shortTitle: "Aadhaar Download & Print",
    categoryCode: "id_cards",
    categoryName: "PAN, Voter & ID Cards",
    subCategory: "aadhaar_ids",
    subCategoryLabel: "Aadhaar & Other IDs",
    iconKey: "aadhaar",
    description:
      "Guided e-Aadhaar PDF download assistance from UIDAI portal, password unlocking, formatting, and high-quality colour/laminated printout.",
    purpose:
      "Retrieves official UIDAI e-Aadhaar PDF documents for official submissions and provides immediate laminated printouts.",
    eligibility: [
      "Aadhaar card holders with an active mobile number registered with UIDAI for OTP verification.",
    ],
    eligibilityNote:
      "User Store provides assistance, document formatting, and printing; User Store is not an authorized UIDAI enrolment centre.",
    requiredDocuments: [
      "Aadhaar Number (12 digits) or Enrolment ID (EID)",
      "Registered mobile phone for UIDAI OTP verification",
    ],
    documentChecklist: [
      {
        label: "Aadhaar Number (12 digits) or Enrolment ID (EID)",
        requirement: "mandatory",
      },
      {
        label: "Registered mobile phone for UIDAI OTP verification",
        requirement: "mandatory",
      },
    ],
    requiredDocumentsSummary: "12-digit Aadhaar number and mobile OTP.",
    applicationSteps: [
      "UIDAI portal lookup: Enter Aadhaar number on official UIDAI download page.",
      "OTP verification: Authenticate via registered mobile OTP.",
      "PDF download & print: Download password-protected e-Aadhaar PDF, unlock, and print.",
    ],
    charges: {
      governmentFee: "₹0 official UIDAI e-Aadhaar download fee.",
      storeAssistanceCharge: STORE_PRICING_FALLBACK,
    },
    processingTime: "Immediate lookup and printing assistance.",
    processingNote:
      "e-Aadhaar is legally valid under the Aadhaar Act as proof of identity and address.",
    officialPortal: {
      label: "UIDAI Official Portal",
      url: "https://uidai.gov.in/",
      authority: "Unique Identification Authority of India (UIDAI)",
    },
    secondaryPortal: {
      label: "MyAadhaar Portal",
      url: "https://myaadhaar.uidai.gov.in/",
      authority: "UIDAI",
    },
    faqs: [
      {
        question: "What is the password for the e-Aadhaar PDF?",
        answer:
          "The password is typically the first 4 letters of your name in CAPITAL letters followed by your Birth Year (YYYY).",
      },
      {
        question: "Is User Store an authorized Aadhaar enrolment centre?",
        answer:
          "User Store provides assisted e-Aadhaar downloading, formatting, and printing services, but is not an authorized UIDAI biometric enrolment centre.",
      },
    ],
    relatedServiceSlugs: ["aadhaar-pvc-order", "new-pan-card"],
    searchKeywords: "aadhaar download print uidai myaadhaar e-aadhaar pdf",
    verificationStatus: "verified",
    sourceReferences: ["https://uidai.gov.in/", "https://myaadhaar.uidai.gov.in/"],
    lastVerifiedDate: "2026-12-12",
    is_active: true,
  },
  {
    id: 309,
    slug: "aadhaar-pvc-order",
    name: "Aadhaar PVC Card Ordering Assistance",
    shortTitle: "Aadhaar PVC Order",
    categoryCode: "id_cards",
    categoryName: "PAN, Voter & ID Cards",
    subCategory: "aadhaar_ids",
    subCategoryLabel: "Aadhaar & Other IDs",
    iconKey: "reprint",
    description:
      "Assisted online ordering of the official secure UIDAI Aadhaar PVC card featuring advanced security features (Hologram, Guilloche pattern, Ghost image) delivered by Speed Post.",
    purpose:
      "Orders a durable, weather-resistant plastic Aadhaar PVC card directly from UIDAI.",
    eligibility: [
      "Aadhaar card holders needing a durable PVC card (works with any registered or unregistered mobile number via OTP).",
    ],
    eligibilityNote:
      "Ordered through official UIDAI MyAadhaar portal gateway.",
    requiredDocuments: [
      "Aadhaar Number (12 digits)",
      "Mobile number for OTP verification (any mobile number can receive OTP)",
    ],
    documentChecklist: [
      {
        label: "Aadhaar Number (12 digits)",
        requirement: "mandatory",
      },
      {
        label: "Mobile number for OTP verification",
        requirement: "mandatory",
      },
    ],
    requiredDocumentsSummary: "12-digit Aadhaar number and mobile number for OTP.",
    applicationSteps: [
      "UIDAI portal entry: Open Order Aadhaar PVC Card on MyAadhaar portal.",
      "OTP authentication: Enter Aadhaar number and verify OTP.",
      "Fee payment: Pay official UIDAI PVC card charge online.",
      "Speed Post dispatch: UIDAI dispatches the PVC card by Speed Post.",
    ],
    charges: {
      governmentFee:
        "Official UIDAI PVC card fee (₹50 inclusive of GST and Speed Post charges) payable online.",
      storeAssistanceCharge: STORE_PRICING_FALLBACK,
    },
    processingTime: "Typically 5 to 15 working days by Speed Post delivery.",
    processingNote: "Dispatched securely by UIDAI to your Aadhaar registered address.",
    officialPortal: {
      label: "MyAadhaar UIDAI Portal",
      url: "https://myaadhaar.uidai.gov.in/genricPVC",
      authority: "Unique Identification Authority of India (UIDAI)",
    },
    faqs: [
      {
        question: "Can I use any mobile number to order an Aadhaar PVC card?",
        answer:
          "Yes, UIDAI allows using any mobile number to receive the OTP for ordering a PVC card, even if not registered with Aadhaar.",
      },
    ],
    relatedServiceSlugs: ["aadhaar-download-print", "new-pan-card"],
    searchKeywords: "aadhaar pvc card order plastic uidai myaadhaar speed post",
    verificationStatus: "verified",
    sourceReferences: ["https://uidai.gov.in/"],
    lastVerifiedDate: "2026-12-12",
    is_active: true,
  },
  {
    id: 310,
    slug: "aadhaar-update-status",
    name: "Aadhaar Update Status Assistance",
    shortTitle: "Aadhaar Status Check",
    categoryCode: "id_cards",
    categoryName: "PAN, Voter & ID Cards",
    subCategory: "aadhaar_ids",
    subCategoryLabel: "Aadhaar & Other IDs",
    iconKey: "status",
    description:
      "Assisted UIDAI portal lookup to check enrolment or demographic update status using Enrolment ID (EID), Service Request Number (SRN), or Update Request Number (URN).",
    purpose:
      "Tracks whether online or centre-based Aadhaar demographic/biometric updates have been processed and approved by UIDAI.",
    eligibility: [
      "Individuals who have filed an Aadhaar enrolment or update request at an Aadhaar centre or online.",
    ],
    eligibilityNote: "Requires valid EID or URN reference slip.",
    requiredDocuments: [
      "Enrolment ID (EID 14 digits + 14 timestamp digits) or URN / SRN number",
    ],
    documentChecklist: [
      {
        label: "Enrolment ID (EID) slip or Update Request Number (URN / SRN)",
        requirement: "mandatory",
      },
    ],
    requiredDocumentsSummary: "EID or URN / SRN reference number slip.",
    applicationSteps: [
      "Lookup: Enter EID or URN reference number on UIDAI status portal.",
      "Status review: Verify if update is completed, under review, or rejected.",
      "Printout: Print status confirmation report.",
    ],
    charges: {
      governmentFee: "₹0 official UIDAI status check fee.",
      storeAssistanceCharge: STORE_PRICING_FALLBACK,
    },
    processingTime: "Immediate live lookup on UIDAI portal.",
    processingNote:
      "Centre updates typically reflect within 7 to 30 working days after packet sync.",
    officialPortal: {
      label: "MyAadhaar UIDAI Status Portal",
      url: "https://myaadhaar.uidai.gov.in/",
      authority: "Unique Identification Authority of India (UIDAI)",
    },
    secondaryPortal: {
      label: "UIDAI Official Portal",
      url: "https://uidai.gov.in/",
      authority: "Unique Identification Authority of India (UIDAI)",
    },
    faqs: [
      {
        question: "What reference number is needed to check Aadhaar update status?",
        answer:
          "You need either the 28-digit Enrolment ID (EID) from your enrolment slip or the Update Request Number (URN) / SRN from an update request.",
      },
    ],
    relatedServiceSlugs: ["aadhaar-download-print", "aadhaar-pvc-order"],
    searchKeywords: "aadhaar status check update eid urn srn uidai myaadhaar",
    verificationStatus: "verified",
    sourceReferences: ["https://myaadhaar.uidai.gov.in/", "https://uidai.gov.in/"],
    lastVerifiedDate: "2026-12-13",
    is_active: true,
  },
];

export const proposedIdCardsCatalogEntries: IdCardsServiceDetail[] = [
  {
    id: 941,
    slug: "epan-download",
    name: "e-PAN Download Assistance",
    shortTitle: "e-PAN Download",
    categoryCode: "id_cards",
    categoryName: "PAN, Voter & ID Cards",
    subCategory: "pan_cards",
    subCategoryLabel: "PAN Card Services",
    iconKey: "reprint",
    description: "Proposed draft service entry for downloading digital e-PAN PDF copies from Protean/UTIITSL.",
    purpose: "Retrieves instant digital e-PAN PDF copy.",
    eligibility: ["PAN holders with active Aadhaar linkage."],
    eligibilityNote: "Proposed draft entry — pending User Store confirmation.",
    requiredDocuments: ["PAN Number", "Aadhaar Number & Mobile OTP"],
    documentChecklist: [{ label: "PAN Number and Aadhaar OTP", requirement: "mandatory" }],
    requiredDocumentsSummary: "PAN, Aadhaar, and OTP.",
    applicationSteps: ["Fetch e-PAN via OTP", "Download PDF"],
    charges: { governmentFee: "Nominal portal download fee (~₹8.26).", storeAssistanceCharge: STORE_PRICING_FALLBACK },
    processingTime: "Immediate.",
    processingNote: "Integrated under New PAN / Reprint.",
    officialPortal: { label: "Income Tax e-PAN", url: "https://www.incometax.gov.in/", authority: "Income Tax Department" },
    faqs: [],
    relatedServiceSlugs: ["new-pan-card"],
    searchKeywords: "epan download pdf",
    verificationStatus: "pending_client_confirmation",
    sourceReferences: ["https://www.incometax.gov.in/"],
    lastVerifiedDate: "2026-12-12",
    is_active: false,
  },
  {
    id: 942,
    slug: "voter-status-tracking",
    name: "Voter Application Status Assistance",
    shortTitle: "Voter Status Check",
    categoryCode: "id_cards",
    categoryName: "PAN, Voter & ID Cards",
    subCategory: "voter_id",
    subCategoryLabel: "Voter ID Services",
    iconKey: "status",
    description: "Proposed draft service entry for standalone Voter application reference tracking.",
    purpose: "Tracks Voter Form 6/8 application status.",
    eligibility: ["Applicants with Voter Form Reference Number."],
    eligibilityNote: "Proposed draft entry — pending User Store confirmation.",
    requiredDocuments: ["Form Reference ID"],
    documentChecklist: [{ label: "Form Reference ID", requirement: "mandatory" }],
    requiredDocumentsSummary: "Reference ID.",
    applicationSteps: ["Enter ID on Voter Portal", "Track status"],
    charges: { governmentFee: "₹0 official fee.", storeAssistanceCharge: STORE_PRICING_FALLBACK },
    processingTime: "Immediate lookup.",
    processingNote: "Covered under general application tracking.",
    officialPortal: { label: "Voter Service Portal", url: "https://voters.eci.gov.in/", authority: "ECI" },
    faqs: [],
    relatedServiceSlugs: ["new-voter-id"],
    searchKeywords: "voter status track reference id",
    verificationStatus: "pending_client_confirmation",
    sourceReferences: ["https://voters.eci.gov.in/"],
    lastVerifiedDate: "2026-12-12",
    is_active: false,
  },
  {
    id: 943,
    slug: "replacement-voter-id",
    name: "Replacement Voter ID Assistance",
    shortTitle: "Replacement Voter ID",
    categoryCode: "id_cards",
    categoryName: "PAN, Voter & ID Cards",
    subCategory: "voter_id",
    subCategoryLabel: "Voter ID Services",
    iconKey: "reprint",
    description: "Proposed draft service entry for replacement EPIC card orders.",
    purpose: "Orders replacement physical EPIC card.",
    eligibility: ["Registered electors with lost/damaged EPIC."],
    eligibilityNote: "Proposed draft entry — pending User Store confirmation.",
    requiredDocuments: ["EPIC Number", "FIR if lost"],
    documentChecklist: [{ label: "EPIC Number", requirement: "mandatory" }],
    requiredDocumentsSummary: "EPIC Number.",
    applicationSteps: ["Submit replacement request on Voter portal"],
    charges: { governmentFee: "Nominal postal/card fees as per ECI rules.", storeAssistanceCharge: STORE_PRICING_FALLBACK },
    processingTime: "15-30 days.",
    processingNote: "Covered under e-EPIC download & correction.",
    officialPortal: { label: "Voter Service Portal", url: "https://voters.eci.gov.in/", authority: "ECI" },
    faqs: [],
    relatedServiceSlugs: ["e-epic-download"],
    searchKeywords: "replacement voter id epic lost",
    verificationStatus: "pending_client_confirmation",
    sourceReferences: ["https://voters.eci.gov.in/"],
    lastVerifiedDate: "2026-12-12",
    is_active: false,
  },
  {
    id: 944,
    slug: "pan-status-tracking",
    name: "PAN Application Status Assistance",
    shortTitle: "PAN Status Tracking",
    categoryCode: "id_cards",
    categoryName: "PAN, Voter & ID Cards",
    subCategory: "pan_cards",
    subCategoryLabel: "PAN Card Services",
    iconKey: "status",
    description: "Proposed draft service entry for tracking PAN application acknowledgement numbers.",
    purpose: "Tracks Protean / UTIITSL PAN application progress.",
    eligibility: ["Applicants holding 15-digit acknowledgement number."],
    eligibilityNote: "Proposed draft entry — pending User Store confirmation.",
    requiredDocuments: ["15-digit Acknowledgement Number"],
    documentChecklist: [{ label: "15-digit Acknowledgement Number", requirement: "mandatory" }],
    requiredDocumentsSummary: "Acknowledgement Number.",
    applicationSteps: ["Enter ACK number on Protean/UTIITSL status tracker"],
    charges: { governmentFee: "₹0 official fee.", storeAssistanceCharge: STORE_PRICING_FALLBACK },
    processingTime: "Immediate lookup.",
    processingNote: "Covered under general application tracking.",
    officialPortal: { label: "Income Tax PAN Status", url: "https://www.incometax.gov.in/", authority: "Income Tax Department" },
    faqs: [],
    relatedServiceSlugs: ["new-pan-card"],
    searchKeywords: "pan status tracking ack number",
    verificationStatus: "pending_client_confirmation",
    sourceReferences: ["https://www.incometax.gov.in/"],
    lastVerifiedDate: "2026-12-12",
    is_active: false,
  },
  {
    id: 945,
    slug: "aadhaar-update-appointment",
    name: "Aadhaar Update Appointment Assistance",
    shortTitle: "Aadhaar Appointment",
    categoryCode: "id_cards",
    categoryName: "PAN, Voter & ID Cards",
    subCategory: "aadhaar_ids",
    subCategoryLabel: "Aadhaar & Other IDs",
    iconKey: "aadhaar",
    description: "Proposed draft service entry for booking Aadhaar Seva Kendra biometric update appointments.",
    purpose: "Schedules biometric or demographic update appointments at authorized Aadhaar enrolment centres.",
    eligibility: ["Residents requiring biometric update or mobile/address update."],
    eligibilityNote: "Proposed draft entry — pending User Store confirmation (User Store is not an enrolment centre).",
    requiredDocuments: ["Aadhaar Number", "Mobile Number"],
    documentChecklist: [{ label: "Aadhaar Number and Mobile", requirement: "mandatory" }],
    requiredDocumentsSummary: "Aadhaar number and mobile.",
    applicationSteps: ["Book slot on UIDAI portal", "Visit Enrolment Centre"],
    charges: { governmentFee: "Standard UIDAI biometric update fee (~₹50/₹100).", storeAssistanceCharge: STORE_PRICING_FALLBACK },
    processingTime: "Appointment slot generated immediately.",
    processingNote: "Requires physical visit to authorized UIDAI centre.",
    officialPortal: { label: "UIDAI Appointment Portal", url: "https://uidai.gov.in/", authority: "UIDAI" },
    faqs: [],
    relatedServiceSlugs: ["aadhaar-download-print"],
    searchKeywords: "aadhaar appointment booking update biometric",
    verificationStatus: "pending_client_confirmation",
    sourceReferences: ["https://uidai.gov.in/"],
    lastVerifiedDate: "2026-12-12",
    is_active: false,
  },
  {
    id: 946,
    slug: "aadhaar-pvc-print",
    name: "Aadhaar PVC Card Print Assistance",
    shortTitle: "Aadhaar PVC Print",
    categoryCode: "id_cards",
    categoryName: "PAN, Voter & ID Cards",
    subCategory: "aadhaar_ids",
    subCategoryLabel: "Aadhaar & Other IDs",
    iconKey: "reprint",
    description: "Proposed draft service entry for local plastic card printing from downloaded e-Aadhaar.",
    purpose: "Locally prints plastic card from downloaded e-Aadhaar PDF.",
    eligibility: ["Aadhaar holders with unlocked e-Aadhaar PDF."],
    eligibilityNote: "Proposed draft entry — pending User Store confirmation (official PVC ordered via UIDAI).",
    requiredDocuments: ["Unlocked e-Aadhaar PDF file"],
    documentChecklist: [{ label: "Unlocked e-Aadhaar PDF", requirement: "mandatory" }],
    requiredDocumentsSummary: "Unlocked PDF file.",
    applicationSteps: ["Format and print plastic card"],
    charges: { governmentFee: "Store printing charges apply.", storeAssistanceCharge: STORE_PRICING_FALLBACK },
    processingTime: "Immediate.",
    processingNote: "Official PVC ordering is handled via Aadhaar PVC Card Ordering Assistance.",
    officialPortal: { label: "UIDAI", url: "https://uidai.gov.in/", authority: "UIDAI" },
    faqs: [],
    relatedServiceSlugs: ["aadhaar-pvc-order"],
    searchKeywords: "aadhaar pvc print plastic local",
    verificationStatus: "pending_client_confirmation",
    sourceReferences: ["https://uidai.gov.in/"],
    lastVerifiedDate: "2026-12-12",
    is_active: false,
  },
];

export function getActiveIdCardsServices(): IdCardsServiceDetail[] {
  return idCardsServicesList.filter((service) => service.is_active);
}

export function getIdCardsServiceBySlug(slug: string): IdCardsServiceDetail | undefined {
  const clean = slug.trim().toLowerCase();
  if (!clean) return undefined;
  return getActiveIdCardsServices().find(
    (service) => service.slug.toLowerCase() === clean,
  );
}

export function getRelatedIdCardsServices(
  service: IdCardsServiceDetail,
  limit = 3,
): IdCardsServiceDetail[] {
  const active = getActiveIdCardsServices();
  const bySlug = new Map(active.map((item) => [item.slug, item]));
  const picked: IdCardsServiceDetail[] = [];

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

export function filterIdCardsServices(
  subCategory: string,
  searchQuery: string,
): IdCardsServiceDetail[] {
  const cleanType = subCategory.trim().toLowerCase();
  const cleanQ = searchQuery
    .trim()
    .replace(/\s+/g, " ")
    .toLowerCase();

  const filtered = getActiveIdCardsServices().filter((service) => {
    if (cleanType && service.subCategory.toLowerCase() !== cleanType) {
      return false;
    }
    if (!cleanQ) return true;
    const haystack = [
      service.name,
      service.shortTitle,
      service.subCategoryLabel,
      service.description,
      service.purpose,
      service.searchKeywords,
      service.requiredDocumentsSummary,
    ]
      .join(" ")
      .toLowerCase();
    return cleanQ.split(" ").every((token) => haystack.includes(token));
  });

  if (!cleanQ) return filtered;

  const scoreItem = (service: IdCardsServiceDetail): number => {
    const title = service.name.toLowerCase();
    const short = service.shortTitle.toLowerCase();
    if (title === cleanQ || short === cleanQ) return 100;
    if (title.startsWith(cleanQ) || short.startsWith(cleanQ)) return 85;
    if (title.includes(cleanQ) || short.includes(cleanQ)) return 75;
    if (service.searchKeywords.toLowerCase().includes(cleanQ)) return 55;
    return 25;
  };

  return filtered.sort((a, b) => scoreItem(b) - scoreItem(a));
}
