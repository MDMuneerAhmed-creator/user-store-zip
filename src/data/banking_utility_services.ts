import {
  STORE_PRICING_FALLBACK,
  ServiceFaqItem,
  ServiceVerificationStatus,
} from "./csc_services.js";

export type BankingUtilitySubCategoryCode =
  | "banking_assistance"
  | "electricity_services"
  | "mobile_dth_services"
  | "lpg_gas_services"
  | "pension_services"
  | "insurance_schemes"
  | "other_utilities";

export interface BankingUtilityServiceDetail {
  id: number;
  slug: string;
  name: string;
  shortTitle: string;
  categoryCode: "banking";
  categoryName: string;
  subCategory: BankingUtilitySubCategoryCode;
  subCategoryLabel: string;
  iconKey:
    | "bank"
    | "electricity"
    | "mobile"
    | "dth"
    | "gas"
    | "pension"
    | "insurance"
    | "water"
    | "utility"
    | "complaint"
    | "print"
    | "status"
    | "download"
    | "life_cert";
  description: string;
  purpose: string;
  eligibility: string[];
  eligibilityNote?: string;
  preparationRequirements: string[];
  preparationSummary: string;
  assistanceSteps: string[];
  charges: {
    officialFee: string;
    storeAssistanceCharge: string;
    notes?: string;
  };
  processingTime: string;
  processingNote?: string;
  providerOptions?: string[];
  officialAuthority: string;
  officialPortalRef?: {
    label: string;
    url: string;
    authority: string;
  };
  safetyNotice?: string;
  faqs: ServiceFaqItem[];
  relatedServiceSlugs: string[];
  searchKeywords: string;
  verificationStatus: ServiceVerificationStatus;
  sourceReferences: string[];
  lastVerifiedDate: string;
  is_active: boolean;
}

export interface BankingUtilitySubCategoryOption {
  code: "" | BankingUtilitySubCategoryCode;
  label: string;
}

export const SAFETY_NOTICE_TEXT =
  "Never share your banking password, OTP, UPI PIN or card security details. Complete sensitive authentication directly through the official service provider.";

export const BANKING_UTILITY_SUB_CATEGORIES: BankingUtilitySubCategoryOption[] = [
  { code: "", label: "All Banking & Utility Services" },
  { code: "banking_assistance", label: "Banking Assistance" },
  { code: "electricity_services", label: "Electricity Services" },
  { code: "mobile_dth_services", label: "Mobile & DTH" },
  { code: "lpg_gas_services", label: "LPG & Gas Services" },
  { code: "pension_services", label: "Pension Services" },
  { code: "insurance_schemes", label: "Insurance & Schemes" },
  { code: "other_utilities", label: "Other Utilities" },
];

export function buildBankingUtilityWhatsappMessage(
  serviceName: string,
  providerName?: string,
): string {
  if (providerName && providerName.trim().length > 0) {
    return [
      "Hello User Store,",
      "",
      "I would like assistance with the following service:",
      "",
      `Service: ${serviceName}`,
      `Provider: ${providerName.trim()}`,
      "",
      "Please confirm the requirements, assistance charges and availability.",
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
    "Please confirm the requirements, assistance charges and availability.",
    "",
    "Thank you.",
  ].join("\n");
}

export function buildBankingUtilityWhatsappUrl(
  whatsappNumber: string,
  serviceName: string,
  providerName?: string,
): string {
  return `https://wa.me/${whatsappNumber}?text=${encodeURIComponent(
    buildBankingUtilityWhatsappMessage(serviceName, providerName),
  )}`;
}

export const bankingUtilityServicesList: BankingUtilityServiceDetail[] = [
  // ==========================================
  // 1. BANKING ASSISTANCE
  // ==========================================
  {
    id: 601,
    slug: "bank-account-opening",
    name: "Bank Account Opening Assistance",
    shortTitle: "Account Opening Help",
    categoryCode: "banking",
    categoryName: "Banking & Utility Help",
    subCategory: "banking_assistance",
    subCategoryLabel: "Banking Assistance",
    iconKey: "bank",
    description:
      "Guided assistance with documentation checklists, zero-balance account (BSBDA) eligibility, and bank branch application preparation.",
    purpose:
      "Helps citizens organize valid identity and address records to open savings accounts at authorized banking branches.",
    eligibility: [
      "Resident individuals meeting KYC norms defined by the Reserve Bank of India.",
      "Eligible for Basic Savings Bank Deposit Account (BSBDA) with zero minimum balance requirement.",
      "Minors can open accounts with parent or legal guardian guardianship.",
    ],
    eligibilityNote:
      "User Store provides informational assistance only. Bank account opening and final approval are determined solely by the authorized bank.",
    preparationRequirements: [
      "Aadhaar Card (linked with active mobile number for verification)",
      "PAN Card (or Form 60 if PAN is not yet allocated)",
      "Recent passport-size colour photographs (2 copies)",
      "Valid proof of local address (if current address differs from Aadhaar)",
      "Initial opening deposit amount where required by the chosen bank tier",
    ],
    preparationSummary:
      "Aadhaar, PAN card (or Form 60), 2 passport photos, and address proof.",
    assistanceSteps: [
      "Visit User Store to review RBI-mandated Officially Valid Documents (OVD).",
      "Get guided assistance filling the standardized savings account opening form.",
      "Prepare self-attested document copies and passport photo affixation.",
      "Submit the verified documentation folder to your nearest authorized bank branch.",
      "Receive passbook and welcome kit directly from the issuing bank upon branch verification.",
    ],
    charges: {
      officialFee:
        "₹0 official account opening charge for Basic Savings Bank Deposit Accounts (BSBDA / PMJDY).",
      storeAssistanceCharge: STORE_PRICING_FALLBACK,
      notes: "Official fees vary by commercial bank and chosen account category.",
    },
    processingTime: "Branch submission typically processed within 2 to 7 working days by the bank.",
    processingNote:
      "User Store does not open accounts directly or collect banking credentials.",
    officialAuthority: "Reserve Bank of India (RBI) / Respective Scheduled Commercial Banks",
    officialPortalRef: {
      label: "Reserve Bank of India Portal",
      url: "https://www.rbi.org.in/",
      authority: "Reserve Bank of India",
    },
    safetyNotice: SAFETY_NOTICE_TEXT,
    faqs: [
      {
        question: "Can User Store open a bank account on this website?",
        answer:
          "No. Bank accounts can only be opened through authorized banking institutions and official bank branches. User Store provides document preparation assistance.",
      },
      {
        question: "Can I open a zero-balance savings account?",
        answer:
          "Yes. Under RBI guidelines, every commercial bank offers Basic Savings Bank Deposit Accounts (BSBDA) without minimum balance requirements.",
      },
      {
        question: "What if I do not have a PAN card?",
        answer:
          "You can submit Form 60 along with valid identity and address proofs, or apply for a new PAN card through our ID card assistance service.",
      },
    ],
    relatedServiceSlugs: [
      "bank-kyc-update",
      "bank-passbook-printing",
      "jan-dhan-yojana",
    ],
    searchKeywords:
      "bank account opening savings account zero balance bsbda kyc passbook rbi form 60",
    verificationStatus: "verified",
    sourceReferences: ["https://www.rbi.org.in/", "https://pmjdy.gov.in/"],
    lastVerifiedDate: "2026-12-13",
    is_active: true,
  },
  {
    id: 602,
    slug: "bank-kyc-update",
    name: "Bank Account KYC Update Guidance",
    shortTitle: "Bank KYC Guidance",
    categoryCode: "banking",
    categoryName: "Banking & Utility Help",
    subCategory: "banking_assistance",
    subCategoryLabel: "Banking Assistance",
    iconKey: "bank",
    description:
      "Guidance on periodic KYC documentation, re-KYC requirements, and official branch or net-banking update procedures.",
    purpose:
      "Assists account holders in preparing compliant Officially Valid Documents (OVD) to prevent account freeze due to pending KYC.",
    eligibility: [
      "Existing bank account holders notified by their bank for periodic re-KYC.",
      "Customers who have changed their residential address, legal name, or marital status.",
    ],
    eligibilityNote:
      "KYC verification is performed exclusively by the authorized banking institution.",
    preparationRequirements: [
      "Original and self-attested copies of Aadhaar Card and PAN Card",
      "Recent passport-size colour photograph",
      "Passbook copy or recent account statement showing customer ID and account number",
      "Standard Re-KYC declaration form from your home bank branch",
    ],
    preparationSummary:
      "Aadhaar, PAN card, passport photograph, and bank passbook copy.",
    assistanceSteps: [
      "Check official RBI guidelines on periodic KYC timeframes (low, medium, or high risk).",
      "Verify that document photocopies are clear, uncropped, and legibly self-attested.",
      "Prepare the physical re-KYC dossier for submission to your home branch.",
      "Learn how to submit re-KYC digitally through your bank's verified official net-banking portal where available.",
    ],
    charges: {
      officialFee: "₹0 official fee for periodic KYC update at all scheduled banks.",
      storeAssistanceCharge: STORE_PRICING_FALLBACK,
    },
    processingTime: "Branch update typically completed within 24 to 48 hours.",
    processingNote:
      "Never share OTPs, net-banking passwords, or debit card PINs during KYC updates.",
    officialAuthority: "Reserve Bank of India (RBI)",
    officialPortalRef: {
      label: "RBI Consumer Education Portal",
      url: "https://www.rbi.org.in/",
      authority: "Reserve Bank of India",
    },
    safetyNotice: SAFETY_NOTICE_TEXT,
    faqs: [
      {
        question: "Why does my bank demand periodic KYC?",
        answer:
          "Under RBI Master Directions, banks must periodically update customer records (every 2 years for high risk, 8 years for medium, and 10 years for low risk).",
      },
      {
        question: "Can I update KYC if my address has changed?",
        answer:
          "Yes. Bring an updated proof of address such as an updated Aadhaar card or voter ID.",
      },
    ],
    relatedServiceSlugs: [
      "bank-account-opening",
      "bank-account-status",
      "bank-passbook-printing",
    ],
    searchKeywords:
      "bank kyc update re-kyc officially valid documents aadhaar pan freeze account",
    verificationStatus: "verified",
    sourceReferences: ["https://www.rbi.org.in/"],
    lastVerifiedDate: "2026-12-13",
    is_active: true,
  },
  {
    id: 603,
    slug: "bank-passbook-printing",
    name: "Bank Passbook Printing Assistance",
    shortTitle: "Passbook & Statement Print",
    categoryCode: "banking",
    categoryName: "Banking & Utility Help",
    subCategory: "banking_assistance",
    subCategoryLabel: "Banking Assistance",
    iconKey: "print",
    description:
      "Physical document printing assistance for digital bank account e-statements, passbook front page copies, and account certificates.",
    purpose:
      "Provides high-resolution paper printouts of official downloaded e-passbooks and account statements for government schemes, subsidies, and visa applications.",
    eligibility: [
      "Account holders requiring hard copies of their bank account verification or recent transaction history.",
    ],
    preparationRequirements: [
      "Downloaded PDF bank e-statement or passbook front page file",
      "PDF password (if statement is encrypted; customer enters password in person)",
    ],
    preparationSummary:
      "Downloaded bank PDF statement and password for in-person unlocking.",
    assistanceSteps: [
      "Bring your official bank e-statement PDF on your phone or USB drive.",
      "Unlock password-protected statements on your own screen in person.",
      "Staff configure high-resolution monochrome or colour laser printouts.",
      "Collect clean, stamped or self-attested pages ready for official department submission.",
    ],
    charges: {
      officialFee: "₹0 official charge for digital e-statements from bank portals.",
      storeAssistanceCharge: STORE_PRICING_FALLBACK,
    },
    processingTime: "Immediate in-store printing (typically 2 to 5 minutes).",
    officialAuthority: "User Store Printing Services & Respective Banks",
    safetyNotice: SAFETY_NOTICE_TEXT,
    faqs: [
      {
        question: "Do you update physical magnetic barcode passbooks?",
        answer:
          "Physical magnetic barcode passbooks must be swiped inside your bank branch's automated passbook printer. User Store prints official digital e-statements and certificates.",
      },
    ],
    relatedServiceSlugs: [
      "bank-account-opening",
      "bank-kyc-update",
      "bank-account-status",
    ],
    searchKeywords:
      "passbook printing bank statement printout pdf e-statement account copy",
    verificationStatus: "verified",
    sourceReferences: ["https://www.rbi.org.in/"],
    lastVerifiedDate: "2026-12-13",
    is_active: true,
  },
  {
    id: 604,
    slug: "bank-account-status",
    name: "Bank Account Status Guidance",
    shortTitle: "Account Status Guidance",
    categoryCode: "banking",
    categoryName: "Banking & Utility Help",
    subCategory: "banking_assistance",
    subCategoryLabel: "Banking Assistance",
    iconKey: "status",
    description:
      "Informational assistance for identifying inoperative, dormant, or debit-frozen bank account status and official revival steps.",
    purpose:
      "Guides account holders through official branch reactivation procedures when accounts are inactive for over 2 years.",
    eligibility: [
      "Savings or current account holders whose accounts have become inactive or dormant.",
    ],
    preparationRequirements: [
      "Passbook or cheque leaf showing account number and branch IFSC",
      "Original Aadhaar and PAN for fresh in-person KYC verification at branch",
      "Written application letter addressed to Branch Manager for account activation",
    ],
    preparationSummary:
      "Account details, original ID proofs, and activation request letter.",
    assistanceSteps: [
      "Identify the reason for account status change (inactivity, pending KYC, or lien).",
      "Prepare a formal account revival application letter.",
      "Assemble required fresh identity and residential proof copies.",
      "Submit to your branch manager and initiate a nominal credit/debit transaction.",
    ],
    charges: {
      officialFee: "₹0 official penalty charge for reactivating inoperative accounts (as per RBI).",
      storeAssistanceCharge: STORE_PRICING_FALLBACK,
    },
    processingTime: "Branch reactivation typically takes 24 to 72 hours.",
    officialAuthority: "Reserve Bank of India (RBI)",
    officialPortalRef: {
      label: "RBI Inoperative Account Guidelines",
      url: "https://www.rbi.org.in/",
      authority: "Reserve Bank of India",
    },
    safetyNotice: SAFETY_NOTICE_TEXT,
    faqs: [
      {
        question: "When does a bank account become dormant?",
        answer:
          "A savings account is treated as inoperative or dormant if there are no customer-induced transactions for over 2 years.",
      },
    ],
    relatedServiceSlugs: [
      "bank-kyc-update",
      "bank-account-opening",
      "banking-service-info",
    ],
    searchKeywords:
      "bank account status dormant inoperative frozen account reactivation rbi",
    verificationStatus: "verified",
    sourceReferences: ["https://www.rbi.org.in/"],
    lastVerifiedDate: "2026-12-13",
    is_active: true,
  },
  {
    id: 605,
    slug: "banking-service-info",
    name: "Banking Service Information",
    shortTitle: "Banking Info & Rights",
    categoryCode: "banking",
    categoryName: "Banking & Utility Help",
    subCategory: "banking_assistance",
    subCategoryLabel: "Banking Assistance",
    iconKey: "bank",
    description:
      "General consumer information regarding banking rights, ombudsman complaints, NEFT/RTGS/IMPS guidelines, and safe digital banking.",
    purpose:
      "Empowers consumers with accurate knowledge on avoiding cyber fraud, financial safety, and official grievance redressal channels.",
    eligibility: ["All bank customers and citizens seeking financial consumer guidance."],
    preparationRequirements: [
      "Details of the concern or transaction reference number for grievance guidance.",
    ],
    preparationSummary: "Concern details and transaction reference numbers.",
    assistanceSteps: [
      "Consult User Store desk for general information on banking procedures.",
      "Learn how to escalate unresolved bank complaints to the RBI Banking Ombudsman (CMS portal).",
      "Review tips on recognizing phishing links, fake customer care numbers, and lottery scams.",
    ],
    charges: {
      officialFee: "₹0 official fee for filing complaints on RBI CMS portal.",
      storeAssistanceCharge: STORE_PRICING_FALLBACK,
    },
    processingTime: "Immediate informational guidance.",
    officialAuthority: "Reserve Bank of India (RBI)",
    officialPortalRef: {
      label: "RBI Official Portal",
      url: "https://www.rbi.org.in/",
      authority: "Reserve Bank of India",
    },
    safetyNotice: SAFETY_NOTICE_TEXT,
    faqs: [
      {
        question: "What is the RBI Banking Ombudsman?",
        answer:
          "It is a senior official appointed by RBI to redress customer complaints against deficiency in banking services if the bank does not resolve the issue within 30 days.",
      },
    ],
    relatedServiceSlugs: [
      "bank-account-opening",
      "bank-kyc-update",
      "bank-account-status",
    ],
    searchKeywords:
      "banking information rbi ombudsman complaint cms fraud awareness consumer rights",
    verificationStatus: "verified",
    sourceReferences: ["https://www.rbi.org.in/"],
    lastVerifiedDate: "2026-12-13",
    is_active: true,
  },

  // ==========================================
  // 2. ELECTRICITY SERVICES (APDCL Focused)
  // ==========================================
  {
    id: 606,
    slug: "electricity-bill-viewing",
    name: "Electricity Bill Viewing Assistance",
    shortTitle: "View APDCL Bill",
    categoryCode: "banking",
    categoryName: "Banking & Utility Help",
    subCategory: "electricity_services",
    subCategoryLabel: "Electricity Services",
    iconKey: "electricity",
    description:
      "Assisted online bill enquiry on the official APDCL portal to check current dues, consumption units, tariff slabs, and due dates.",
    purpose:
      "Helps Assam electricity consumers verify outstanding amounts and bill particulars accurately before payment.",
    eligibility: [
      "Electricity consumers in Assam under Assam Power Distribution Company Limited (APDCL).",
    ],
    preparationRequirements: [
      "10-digit or 12-digit APDCL Consumer Number (printed on previous electricity bill)",
      "Sub-division or Electrical Circle name",
    ],
    preparationSummary: "APDCL consumer number from any previous electricity bill.",
    assistanceSteps: [
      "Provide your 10-digit APDCL consumer number to the User Store desk.",
      "Staff navigate to the official APDCL portal (apdcl.org) on the customer-facing terminal.",
      "Verify consumer name, meter number, billing period, and total payable amount.",
      "Receive clear explanation of current charges and rebate due date.",
    ],
    charges: {
      officialFee: "₹0 official portal charge for viewing bills on APDCL.",
      storeAssistanceCharge: STORE_PRICING_FALLBACK,
    },
    processingTime: "Immediate lookup (typically 2 to 3 minutes).",
    officialAuthority: "Assam Power Distribution Company Limited (APDCL)",
    officialPortalRef: {
      label: "APDCL Official Portal",
      url: "https://www.apdcl.org/website/",
      authority: "Assam Power Distribution Company Limited",
    },
    faqs: [
      {
        question: "Where can I find my APDCL Consumer Number?",
        answer:
          "Your Consumer Number is a 10-digit number prominently printed on the top section of any previous paper or digital APDCL electricity bill.",
      },
    ],
    relatedServiceSlugs: [
      "electricity-bill-download",
      "electricity-bill-payment",
      "new-electricity-connection",
    ],
    searchKeywords:
      "electricity bill viewing apdcl current bill view check power bill assam consumer number",
    verificationStatus: "verified",
    sourceReferences: ["https://www.apdcl.org/website/"],
    lastVerifiedDate: "2026-12-13",
    is_active: true,
  },
  {
    id: 607,
    slug: "electricity-bill-download",
    name: "Electricity Bill Download",
    shortTitle: "Download APDCL Bill",
    categoryCode: "banking",
    categoryName: "Banking & Utility Help",
    subCategory: "electricity_services",
    subCategoryLabel: "Electricity Services",
    iconKey: "download",
    description:
      "Assisted digital download and high-resolution paper printout of official APDCL electricity bill PDFs for residential and commercial connections.",
    purpose:
      "Retrieves official signed APDCL electricity bill PDFs for address verification, loan processing, government schemes, or personal record keeping.",
    eligibility: [
      "Registered domestic, commercial, or industrial power consumers under APDCL.",
    ],
    preparationRequirements: [
      "10-digit APDCL Consumer Number",
      "Registered mobile number (if OTP verification is required by APDCL portal)",
    ],
    preparationSummary: "APDCL consumer number and previous bill reference.",
    assistanceSteps: [
      "Submit your APDCL consumer number at User Store.",
      "Staff access the official APDCL website and generate the latest digital bill PDF.",
      "Verify that the PDF contains the complete QR code, consumer particulars, and meter reading.",
      "Collect high-quality laser printouts and a digital copy sent to your phone.",
    ],
    charges: {
      officialFee: "₹0 official portal download fee on APDCL.",
      storeAssistanceCharge: STORE_PRICING_FALLBACK,
    },
    processingTime: "Immediate download and printing (3 to 5 minutes).",
    officialAuthority: "Assam Power Distribution Company Limited (APDCL)",
    officialPortalRef: {
      label: "APDCL Official Portal",
      url: "https://www.apdcl.org/website/",
      authority: "Assam Power Distribution Company Limited",
    },
    faqs: [
      {
        question: "Can an APDCL electricity bill be used as official address proof?",
        answer:
          "Yes. A recent electricity bill (within the last 3 months) is widely accepted as an Officially Valid Document (OVD) for bank accounts, passport, and government certificates.",
      },
    ],
    relatedServiceSlugs: [
      "electricity-bill-viewing",
      "electricity-bill-payment",
      "new-electricity-connection",
    ],
    searchKeywords:
      "electricity bill download apdcl pdf printout address proof current bill assam",
    verificationStatus: "verified",
    sourceReferences: ["https://www.apdcl.org/website/"],
    lastVerifiedDate: "2026-12-13",
    is_active: true,
  },
  {
    id: 6, // Reusing legacy service ID 6
    slug: "electricity-bill-payment",
    name: "Electricity Bill Payment Assistance",
    shortTitle: "APDCL Bill Payment Help",
    categoryCode: "banking",
    categoryName: "Banking & Utility Help",
    subCategory: "electricity_services",
    subCategoryLabel: "Electricity Services",
    iconKey: "electricity",
    description:
      "Guided navigation to the official APDCL portal for secure bill settlement and immediate generation of official payment confirmation receipts.",
    purpose:
      "Assists consumers in safely paying electricity dues through authorized APDCL online portals with physical receipt printing.",
    eligibility: [
      "All active LT and HT power consumers of APDCL in Assam.",
    ],
    preparationRequirements: [
      "10-digit APDCL Consumer Number",
      "Bill amount to be settled via authorized digital payment or customer's own payment instrument",
    ],
    preparationSummary: "APDCL consumer number and payment confirmation details.",
    assistanceSteps: [
      "Look up the current outstanding bill on the official APDCL portal.",
      "Review bill breakdown including energy charges, electricity duty, and fuel surcharge.",
      "Complete payment through authorized payment gateway channels on the APDCL portal.",
      "Collect the official APDCL Transaction Acknowledgement and printed receipt.",
    ],
    charges: {
      officialFee: "Actual electricity bill amount as billed by APDCL.",
      storeAssistanceCharge: STORE_PRICING_FALLBACK,
      notes: "User Store charges nominal assistance fee for portal navigation and receipt printing.",
    },
    processingTime: "Instant payment processing and receipt generation on APDCL portal.",
    officialAuthority: "Assam Power Distribution Company Limited (APDCL)",
    officialPortalRef: {
      label: "APDCL Payment Portal",
      url: "https://www.apdcl.org/website/",
      authority: "Assam Power Distribution Company Limited",
    },
    faqs: [
      {
        question: "How soon is the APDCL payment reflected in the system?",
        answer:
          "Payments made via official APDCL portal channels are usually credited instantaneously or within 24 hours.",
      },
      {
        question: "Do I get an official receipt?",
        answer:
          "Yes. Every transaction generates an official APDCL payment acknowledgement receipt with a unique transaction reference number.",
      },
    ],
    relatedServiceSlugs: [
      "electricity-bill-viewing",
      "electricity-bill-download",
      "electricity-complaint-guidance",
    ],
    searchKeywords:
      "electricity bill payment apdcl power bill pay current bill assam receipt online",
    verificationStatus: "verified",
    sourceReferences: ["https://www.apdcl.org/website/"],
    lastVerifiedDate: "2026-12-13",
    is_active: true,
  },
  {
    id: 608,
    slug: "new-electricity-connection",
    name: "New Electricity Connection Guidance",
    shortTitle: "New APDCL Connection",
    categoryCode: "banking",
    categoryName: "Banking & Utility Help",
    subCategory: "electricity_services",
    subCategoryLabel: "Electricity Services",
    iconKey: "electricity",
    description:
      "Step-by-step guidance for applying for a new domestic or commercial LT electricity connection on the official APDCL portal.",
    purpose:
      "Assists applicants in organizing identity proofs, land ownership/tenancy records, and wiring test reports for clean APDCL submission.",
    eligibility: [
      "Property owners or legal tenants applying for new electrical service connection in Assam.",
    ],
    preparationRequirements: [
      "Identity Proof (Aadhaar Card or Voter ID of applicant)",
      "Proof of Ownership / Occupancy (Sale Deed, Land Revenue Receipt, or Rental Agreement with NOC)",
      "Licensed Electrical Contractor Wiring Completion & Test Report",
      "Passport-size photograph of the applicant",
    ],
    preparationSummary:
      "Aadhaar, land/rental deed, licensed wiring test report, and photograph.",
    assistanceSteps: [
      "Review connected load requirements (kW) for residential or commercial use.",
      "Organize and scan required ownership deeds and wiring test certificates.",
      "Prepare application form on the official APDCL / Sewa Setu portal.",
      "Track field inspection and demand note estimation from the local electrical sub-division.",
    ],
    charges: {
      officialFee:
        "Statutory security deposit, service connection charges, and meter charges as estimated by APDCL.",
      storeAssistanceCharge: STORE_PRICING_FALLBACK,
    },
    processingTime:
      "Typically 7 to 15 working days following inspection and payment of APDCL demand note.",
    officialAuthority: "Assam Power Distribution Company Limited (APDCL)",
    officialPortalRef: {
      label: "APDCL Official Portal",
      url: "https://www.apdcl.org/website/",
      authority: "Assam Power Distribution Company Limited",
    },
    faqs: [
      {
        question: "Can tenants apply for a new APDCL connection?",
        answer:
          "Yes, tenants can apply with a valid registered rent agreement and a No Objection Certificate (NOC) from the property owner.",
      },
    ],
    relatedServiceSlugs: [
      "electricity-bill-viewing",
      "electricity-bill-download",
      "electricity-bill-payment",
    ],
    searchKeywords:
      "new electricity connection apdcl meter application lt line power connection assam",
    verificationStatus: "verified",
    sourceReferences: ["https://www.apdcl.org/website/"],
    lastVerifiedDate: "2026-12-13",
    is_active: true,
  },
  {
    id: 609,
    slug: "electricity-complaint-guidance",
    name: "Electricity Complaint Registration Guidance",
    shortTitle: "APDCL Complaint Help",
    categoryCode: "banking",
    categoryName: "Banking & Utility Help",
    subCategory: "electricity_services",
    subCategoryLabel: "Electricity Services",
    iconKey: "complaint",
    description:
      "Assistance with lodging official power supply disruption, meter defect, or billing dispute complaints with APDCL.",
    purpose:
      "Guides consumers to register complaints on the 1912 helpline or official APDCL grievance portal and track docket status.",
    eligibility: [
      "Consumers facing power outages, transformer breakdown, fast/burnt meter, or incorrect billing.",
    ],
    preparationRequirements: [
      "10-digit APDCL Consumer Number",
      "Contact phone number and detailed description of the complaint",
      "Meter reading photograph (for billing disputes or defective meter claims)",
    ],
    preparationSummary: "Consumer number, mobile number, and meter reading photo.",
    assistanceSteps: [
      "Identify the nature of the grievance (supply outage, meter fault, or billing dispute).",
      "Guide consumer to dial official toll-free 1912 or navigate APDCL online grievance redressal.",
      "Record the official complaint docket number for subsequent status tracking.",
    ],
    charges: {
      officialFee: "₹0 official charge for lodging complaints on APDCL / 1912.",
      storeAssistanceCharge: STORE_PRICING_FALLBACK,
    },
    processingTime: "Outage complaints typically acknowledged within 1 to 4 hours.",
    officialAuthority: "Assam Power Distribution Company Limited (APDCL)",
    officialPortalRef: {
      label: "APDCL Grievance Portal",
      url: "https://www.apdcl.org/website/",
      authority: "Assam Power Distribution Company Limited",
    },
    faqs: [
      {
        question: "What is the official APDCL electricity helpline number?",
        answer:
          "The official 24x7 toll-free electricity helpline in Assam is 1912.",
      },
    ],
    relatedServiceSlugs: [
      "electricity-bill-viewing",
      "electricity-bill-payment",
      "new-electricity-connection",
    ],
    searchKeywords:
      "electricity complaint apdcl 1912 power cut meter burnt billing dispute assam",
    verificationStatus: "verified",
    sourceReferences: ["https://www.apdcl.org/website/"],
    lastVerifiedDate: "2026-12-13",
    is_active: true,
  },

  // ==========================================
  // 3. MOBILE & DTH SERVICES
  // ==========================================
  {
    id: 610,
    slug: "prepaid-mobile-recharge",
    name: "Prepaid Mobile Recharge Assistance",
    shortTitle: "Mobile Recharge Help",
    categoryCode: "banking",
    categoryName: "Banking & Utility Help",
    subCategory: "mobile_dth_services",
    subCategoryLabel: "Mobile & DTH Services",
    iconKey: "mobile",
    description:
      "Assisted plan selection and navigation to official telecom provider payment portals for daily data, unlimited calling, and annual validity packs.",
    purpose:
      "Helps mobile subscribers choose the most cost-effective official recharge plans from authorized operators.",
    eligibility: [
      "Active prepaid subscribers of Jio, Airtel, Vodafone Idea (Vi), and BSNL.",
    ],
    providerOptions: ["Jio", "Airtel", "Vi (Vodafone Idea)", "BSNL"],
    preparationRequirements: [
      "10-digit mobile number",
      "Telecom operator and telecom circle (e.g., Assam / North East)",
      "Desired plan type (unlimited, data booster, or annual validity)",
    ],
    preparationSummary: "10-digit mobile number and telecom operator name.",
    assistanceSteps: [
      "Provide your 10-digit mobile number and telecom operator.",
      "Review current official tariffs and best-value validity packs on provider systems.",
      "Complete recharge securely through authorized operator channels.",
      "Receive instant SMS confirmation from your telecom provider.",
    ],
    charges: {
      officialFee: "Actual recharge plan price as defined by the telecom operator.",
      storeAssistanceCharge: STORE_PRICING_FALLBACK,
    },
    processingTime: "Instant recharge confirmation.",
    officialAuthority: "Telecom Regulatory Authority of India (TRAI) & Supported Operators",
    faqs: [
      {
        question: "Which telecom operators are supported?",
        answer:
          "User Store supports recharge assistance for all major Indian operators including Jio, Airtel, Vi, and BSNL.",
      },
    ],
    relatedServiceSlugs: [
      "postpaid-mobile-bill",
      "dth-recharge",
      "broadband-bill-assistance",
    ],
    searchKeywords:
      "prepaid mobile recharge jio airtel vi bsnl plan validity data calling",
    verificationStatus: "verified",
    sourceReferences: ["https://www.trai.gov.in/"],
    lastVerifiedDate: "2026-12-13",
    is_active: true,
  },
  {
    id: 611,
    slug: "postpaid-mobile-bill",
    name: "Postpaid Mobile Bill Assistance",
    shortTitle: "Postpaid Bill Help",
    categoryCode: "banking",
    categoryName: "Banking & Utility Help",
    subCategory: "mobile_dth_services",
    subCategoryLabel: "Mobile & DTH Services",
    iconKey: "mobile",
    description:
      "Assisted postpaid bill viewing, detailed invoice download, and official online payment guidance for telecom subscribers.",
    purpose:
      "Helps postpaid subscribers review itemized usage charges and settle bills before due dates to avoid late payment fees.",
    eligibility: [
      "Postpaid mobile subscribers of Jio, Airtel, Vi, or BSNL.",
    ],
    providerOptions: ["Jio Postpaid Plus", "Airtel Postpaid", "Vi Postpaid", "BSNL Postpaid"],
    preparationRequirements: [
      "10-digit postpaid mobile number or relationship account number",
      "Previous postpaid invoice or account statement",
    ],
    preparationSummary: "10-digit postpaid number and operator name.",
    assistanceSteps: [
      "Look up outstanding bill amount and billing cycle dates.",
      "Download official itemized GST tax invoice PDF.",
      "Navigate to authorized provider payment gateway for settlement.",
      "Collect printed payment receipt.",
    ],
    charges: {
      officialFee: "Actual postpaid bill amount as billed by the telecom provider.",
      storeAssistanceCharge: STORE_PRICING_FALLBACK,
    },
    processingTime: "Immediate bill lookup and receipt generation.",
    officialAuthority: "Supported Telecom Providers",
    faqs: [
      {
        question: "Can I download my postpaid tax invoice here?",
        answer:
          "Yes, we can help you download and print your official itemized monthly GST tax invoice.",
      },
    ],
    relatedServiceSlugs: [
      "prepaid-mobile-recharge",
      "dth-recharge",
      "broadband-bill-assistance",
    ],
    searchKeywords:
      "postpaid mobile bill payment airtel jio vi bsnl invoice gst download",
    verificationStatus: "verified",
    sourceReferences: ["https://www.trai.gov.in/"],
    lastVerifiedDate: "2026-12-13",
    is_active: true,
  },
  {
    id: 612,
    slug: "dth-recharge",
    name: "DTH Recharge Assistance",
    shortTitle: "DTH Recharge Help",
    categoryCode: "banking",
    categoryName: "Banking & Utility Help",
    subCategory: "mobile_dth_services",
    subCategoryLabel: "Mobile & DTH Services",
    iconKey: "dth",
    description:
      "Guidance for checking DTH subscriber account balance, due date, official monthly recharge packages, and channel additions.",
    purpose:
      "Helps television viewers keep DTH satellite connections active through official operator channels without disruption.",
    eligibility: [
      "Subscribers of Tata Play, Airtel Digital TV, Dish TV, Sun Direct, and D2H.",
    ],
    providerOptions: [
      "Tata Play",
      "Airtel Digital TV",
      "Dish TV",
      "Sun Direct",
      "D2H",
    ],
    preparationRequirements: [
      "Subscriber ID / Customer ID / Smart Card Number (VC Number)",
      "Registered mobile number with the DTH operator",
    ],
    preparationSummary: "DTH subscriber ID or Viewing Card (VC) number.",
    assistanceSteps: [
      "Enter your DTH subscriber ID or Viewing Card number.",
      "Verify account status, current balance, and monthly pack due date.",
      "Select official curated channel packages or customized a-la-carte channels.",
      "Complete recharge and restore television viewing instantly.",
    ],
    charges: {
      officialFee: "Actual recharge package amount set by the DTH provider.",
      storeAssistanceCharge: STORE_PRICING_FALLBACK,
    },
    processingTime: "Instant account recharge and broadcast reactivation.",
    officialAuthority: "Supported DTH Satellite Television Operators",
    faqs: [
      {
        question: "How do I find my DTH Subscriber ID?",
        answer:
          "Press the 'Home' or 'Menu' button on your DTH remote control, or check the label on your satellite set-top box / smart card.",
      },
    ],
    relatedServiceSlugs: [
      "prepaid-mobile-recharge",
      "broadband-bill-assistance",
      "electricity-bill-payment",
    ],
    searchKeywords:
      "dth recharge tata play airtel digital tv dish tv d2h sun direct smart card vc number",
    verificationStatus: "verified",
    sourceReferences: ["https://www.trai.gov.in/"],
    lastVerifiedDate: "2026-12-13",
    is_active: true,
  },
  {
    id: 613,
    slug: "broadband-bill-assistance",
    name: "Broadband Bill Assistance",
    shortTitle: "Broadband Bill Help",
    categoryCode: "banking",
    categoryName: "Banking & Utility Help",
    subCategory: "mobile_dth_services",
    subCategoryLabel: "Mobile & DTH Services",
    iconKey: "mobile",
    description:
      "Assistance with viewing high-speed broadband and fiber internet invoices, plan renewals, and official bill payment guidance.",
    purpose:
      "Supports residential and home-office internet users with official broadband bill retrieval and payment navigation.",
    eligibility: [
      "Subscribers of fiber internet providers including JioFiber, Airtel Xstream, BSNL FTTH, and Railwire.",
    ],
    providerOptions: [
      "JioFiber",
      "Airtel Xstream Fiber",
      "BSNL Bharat Fibre (FTTH)",
      "Railwire",
    ],
    preparationRequirements: [
      "Broadband Account Number, Landline Number, or Registered Mobile Number",
      "Previous broadband invoice or account notification",
    ],
    preparationSummary: "Broadband account number or registered phone number.",
    assistanceSteps: [
      "Verify broadband subscriber account and active speed plan.",
      "Check invoice due date, plan validity, and data quota status.",
      "Complete payment via official operator gateway.",
      "Collect printed confirmation receipt.",
    ],
    charges: {
      officialFee: "Actual broadband subscription fee as billed by the ISP.",
      storeAssistanceCharge: STORE_PRICING_FALLBACK,
    },
    processingTime: "Immediate lookup and payment confirmation.",
    officialAuthority: "Supported Internet Service Providers",
    faqs: [
      {
        question: "Can I pay my BSNL Bharat Fibre bill here?",
        answer:
          "Yes, we provide guided assistance to view and settle BSNL FTTH bills through official BSNL portal payment channels.",
      },
    ],
    relatedServiceSlugs: [
      "postpaid-mobile-bill",
      "prepaid-mobile-recharge",
      "dth-recharge",
    ],
    searchKeywords:
      "broadband bill fiber internet jiofiber airtel xstream bsnl ftth railwire wifi payment",
    verificationStatus: "verified",
    sourceReferences: ["https://www.trai.gov.in/"],
    lastVerifiedDate: "2026-12-13",
    is_active: true,
  },

  // ==========================================
  // 4. LPG & GAS SERVICES
  // ==========================================
  {
    id: 614,
    slug: "lpg-cylinder-booking",
    name: "LPG Cylinder Booking Assistance",
    shortTitle: "LPG Gas Booking",
    categoryCode: "banking",
    categoryName: "Banking & Utility Help",
    subCategory: "lpg_gas_services",
    subCategoryLabel: "LPG & Gas Services",
    iconKey: "gas",
    description:
      "Assisted domestic 14.2 kg LPG refill cylinder booking via official IVRS, WhatsApp bot, or OMC consumer portals.",
    purpose:
      "Helps LPG consumers quickly book refill cylinders without login confusion, missed booking deadlines, or booking errors.",
    eligibility: [
      "Registered domestic LPG consumers of Indane (IOCL), Bharatgas (BPCL), or HP Gas (HPCL).",
    ],
    providerOptions: ["Indane (IndianOil)", "Bharatgas (BPCL)", "HP Gas (HPCL)"],
    preparationRequirements: [
      "17-digit LPG Consumer ID or 6/7-digit Consumer Number with distributor name",
      "Registered mobile number with the LPG agency",
      "LPG blue book / subscription voucher (SV) copy",
    ],
    preparationSummary: "17-digit LPG ID or consumer number and distributor name.",
    assistanceSteps: [
      "Provide your LPG Consumer Number or 17-digit LPG ID.",
      "Select your authorized oil company (Indane, Bharatgas, or HP Gas).",
      "Staff initiate booking on official OMC portals or guided WhatsApp booking channels.",
      "Receive official Booking Reference Number and SMS confirmation from the oil company.",
    ],
    charges: {
      officialFee: "Actual subsidized or non-subsidized refill cylinder price set by OMC.",
      storeAssistanceCharge: STORE_PRICING_FALLBACK,
    },
    processingTime: "Instant booking acknowledgement; delivery depends on local distributor schedule.",
    officialAuthority: "Ministry of Petroleum and Natural Gas & Oil Marketing Companies",
    officialPortalRef: {
      label: "MyLPG Portal",
      url: "https://www.mylpg.in/",
      authority: "Ministry of Petroleum and Natural Gas",
    },
    faqs: [
      {
        question: "How do I find my 17-digit LPG ID?",
        answer:
          "Your 17-digit LPG ID is printed on the front page of your domestic gas passbook (Blue Book) or previous cash memo receipts.",
      },
    ],
    relatedServiceSlugs: [
      "lpg-subsidy-status",
      "new-lpg-connection",
      "lpg-consumer-kyc",
    ],
    searchKeywords:
      "lpg cylinder booking gas booking indane bharatgas hp gas refill mylpg cylinder",
    verificationStatus: "verified",
    sourceReferences: ["https://www.mylpg.in/"],
    lastVerifiedDate: "2026-12-13",
    is_active: true,
  },
  {
    id: 615,
    slug: "lpg-subsidy-status",
    name: "LPG Subsidy Status Assistance",
    shortTitle: "LPG Subsidy Status",
    categoryCode: "banking",
    categoryName: "Banking & Utility Help",
    subCategory: "lpg_gas_services",
    subCategoryLabel: "LPG & Gas Services",
    iconKey: "status",
    description:
      "Guided verification of Direct Benefit Transfer (PAHAL / DBTL) LPG subsidy credit records and bank account linking status.",
    purpose:
      "Enables consumers to verify whether LPG subsidy credits are successfully routed to their Aadhaar-linked bank accounts.",
    eligibility: [
      "Consumers enrolled under the PAHAL (DBTL) scheme or PM Ujjwala Yojana.",
    ],
    providerOptions: ["Indane (IndianOil)", "Bharatgas (BPCL)", "HP Gas (HPCL)"],
    preparationRequirements: [
      "17-digit LPG ID or 10-digit registered mobile number",
      "Bank account details linked for subsidy disbursement",
    ],
    preparationSummary: "17-digit LPG ID and linked bank account details.",
    assistanceSteps: [
      "Access the official MyLPG.in portal.",
      "Look up recent cylinder order history and subsidy disbursement details.",
      "Verify subsidy credit amount, transaction date, and recipient bank account number.",
      "Identify reasons for failed subsidies (such as unlinked Aadhaar or NPCI mapping failure).",
    ],
    charges: {
      officialFee: "₹0 official portal fee for checking subsidy status.",
      storeAssistanceCharge: STORE_PRICING_FALLBACK,
    },
    processingTime: "Immediate lookup (typically 2 to 4 minutes).",
    officialAuthority: "Ministry of Petroleum and Natural Gas (PAHAL / DBTL)",
    officialPortalRef: {
      label: "MyLPG Portal",
      url: "https://www.mylpg.in/",
      authority: "Ministry of Petroleum and Natural Gas",
    },
    faqs: [
      {
        question: "Why did my LPG subsidy stop coming to my bank account?",
        answer:
          "Subsidy can stop if your Aadhaar is not seeded with NPCI mapper at your bank, if KYC is pending with the gas agency, or if annual consumption exceeds limits.",
      },
    ],
    relatedServiceSlugs: [
      "lpg-cylinder-booking",
      "lpg-consumer-kyc",
      "new-lpg-connection",
    ],
    searchKeywords:
      "lpg subsidy status check pahal dbtl gas subsidy indane bharatgas hp gas mylpg",
    verificationStatus: "verified",
    sourceReferences: ["https://www.mylpg.in/"],
    lastVerifiedDate: "2026-12-13",
    is_active: true,
  },
  {
    id: 616,
    slug: "new-lpg-connection",
    name: "New LPG Connection Guidance",
    shortTitle: "New Gas Connection",
    categoryCode: "banking",
    categoryName: "Banking & Utility Help",
    subCategory: "lpg_gas_services",
    subCategoryLabel: "LPG & Gas Services",
    iconKey: "gas",
    description:
      "Documentation guidance and application assistance for new domestic LPG gas connections and PM Ujjwala scheme registration.",
    purpose:
      "Assists new households in organizing address proofs, identity documents, and SV (Subscription Voucher) paperwork for gas agencies.",
    eligibility: [
      "Any Indian citizen aged 18+ without an existing domestic LPG connection in the same household.",
      "Adult women from eligible BPL/SECC households for PM Ujjwala Yojana (PMUY).",
    ],
    providerOptions: [
      "Indane (IndianOil)",
      "Bharatgas (BPCL)",
      "HP Gas (HPCL)",
      "PM Ujjwala Yojana (PMUY)",
    ],
    preparationRequirements: [
      "Aadhaar Card of the applicant and adult family members",
      "Valid Proof of Address (Ration Card, Electricity Bill, or Voter ID)",
      "Bank account details (Bank Passbook copy showing IFSC and Account Number)",
      "Passport-size colour photographs (2 copies)",
      "Ration Card or local authority family tree declaration",
    ],
    preparationSummary:
      "Aadhaar, address proof, bank passbook copy, ration card, and photographs.",
    assistanceSteps: [
      "Verify applicant eligibility and nearest authorized distributor territory.",
      "Prepare online pre-registration on official OMC portals or PM Ujjwala portal.",
      "Compile the complete physical dossier for local distributor verification.",
      "Receive Subscription Voucher (SV) and regulator/cylinder delivery upon agency approval.",
    ],
    charges: {
      officialFee:
        "Security deposit for cylinder and pressure regulator as prescribed by OMC (₹0 upfront deposit under PM Ujjwala).",
      storeAssistanceCharge: STORE_PRICING_FALLBACK,
    },
    processingTime: "Typically 3 to 7 working days following distributor verification.",
    officialAuthority: "Ministry of Petroleum and Natural Gas (PMUY / OMCs)",
    officialPortalRef: {
      label: "MyLPG Portal",
      url: "https://www.mylpg.in/",
      authority: "Ministry of Petroleum and Natural Gas",
    },
    faqs: [
      {
        question: "What is PM Ujjwala Yojana?",
        answer:
          "PM Ujjwala Yojana provides deposit-free LPG connections to adult women from eligible underprivileged households.",
      },
    ],
    relatedServiceSlugs: [
      "lpg-cylinder-booking",
      "lpg-consumer-kyc",
      "lpg-subsidy-status",
    ],
    searchKeywords:
      "new lpg connection gas connection apply ujjwala pmuy indane bharatgas hp gas",
    verificationStatus: "verified",
    sourceReferences: ["https://www.mylpg.in/"],
    lastVerifiedDate: "2026-12-13",
    is_active: true,
  },
  {
    id: 617,
    slug: "lpg-consumer-kyc",
    name: "LPG Consumer KYC Guidance",
    shortTitle: "LPG KYC Guidance",
    categoryCode: "banking",
    categoryName: "Banking & Utility Help",
    subCategory: "lpg_gas_services",
    subCategoryLabel: "LPG & Gas Services",
    iconKey: "gas",
    description:
      "Step-by-step guidance for completing mandatory LPG e-KYC and biometric verification at authorized local distributorships.",
    purpose:
      "Assists LPG consumers in fulfilling mandatory Aadhaar e-KYC compliance to maintain active cylinder supply and uninterrupted subsidies.",
    eligibility: [
      "All active domestic LPG consumers notified for Aadhaar biometric e-KYC by oil companies.",
    ],
    providerOptions: ["Indane (IndianOil)", "Bharatgas (BPCL)", "HP Gas (HPCL)"],
    preparationRequirements: [
      "Original Aadhaar Card",
      "Active mobile number linked with Aadhaar",
      "LPG Blue Book / Consumer Number",
    ],
    preparationSummary: "Original Aadhaar Card and LPG consumer passbook.",
    assistanceSteps: [
      "Verify whether your consumer record requires biometric or digital e-KYC.",
      "Guide consumer on completing Aadhaar face-authentication or in-person distributor biometric scan.",
      "Verify updated KYC submission receipt.",
    ],
    charges: {
      officialFee: "₹0 official fee for mandatory LPG e-KYC verification.",
      storeAssistanceCharge: STORE_PRICING_FALLBACK,
    },
    processingTime: "Immediate biometric verification at authorized distributor desk.",
    officialAuthority: "Oil Marketing Companies (IOCL, BPCL, HPCL)",
    officialPortalRef: {
      label: "MyLPG Portal",
      url: "https://www.mylpg.in/",
      authority: "Ministry of Petroleum and Natural Gas",
    },
    faqs: [
      {
        question: "Is biometric e-KYC mandatory for LPG gas?",
        answer:
          "Yes. Oil Marketing Companies mandate Aadhaar-based biometric e-KYC to eliminate ghost connections and ensure subsidy delivery.",
      },
    ],
    relatedServiceSlugs: [
      "lpg-cylinder-booking",
      "lpg-subsidy-status",
      "new-lpg-connection",
    ],
    searchKeywords:
      "lpg consumer kyc gas ekyc aadhaar biometric verification indane bharatgas hp gas",
    verificationStatus: "verified",
    sourceReferences: ["https://www.mylpg.in/"],
    lastVerifiedDate: "2026-12-13",
    is_active: true,
  },

  // ==========================================
  // 5. PENSION SERVICES
  // ==========================================
  {
    id: 618,
    slug: "jeevan-pramaan",
    name: "Jeevan Pramaan Digital Life Certificate Assistance",
    shortTitle: "Jeevan Pramaan DLC",
    categoryCode: "banking",
    categoryName: "Banking & Utility Help",
    subCategory: "pension_services",
    subCategoryLabel: "Pension Services",
    iconKey: "life_cert",
    description:
      "Guided assistance for central, state, and defense pensioners to prepare details for Digital Life Certificate (DLC) submission.",
    purpose:
      "Helps pensioners generate Pramaan ID and submit life certificates to disbursing banks and treasuries without travelling to government offices.",
    eligibility: [
      "Retired central government, state government, defense, railway, or EPFO EPS-95 pensioners.",
    ],
    preparationRequirements: [
      "Pension Payment Order (PPO) Number",
      "Pension disbursing Bank Account Number and Branch IFSC",
      "Aadhaar Card linked with active mobile number",
      "Pension Sanctioning Authority and Disbursing Agency details",
    ],
    preparationSummary:
      "PPO number, pension bank account number, Aadhaar card, and mobile number.",
    assistanceSteps: [
      "Verify pensioner's PPO number and exact disbursing agency name.",
      "Check registered mobile number for official OTP delivery.",
      "Guide pensioner through biometric / facial recognition authentication on supported official Jeevan Pramaan client software.",
      "Download and print the official Jeevan Pramaan Digital Life Certificate receipt containing Pramaan ID.",
    ],
    charges: {
      officialFee: "₹0 official government fee for Jeevan Pramaan generation.",
      storeAssistanceCharge: STORE_PRICING_FALLBACK,
    },
    processingTime: "Immediate DLC generation upon successful biometric authentication.",
    processingNote:
      "Biometric or facial authentication must be performed in person through supported official Jeevan Pramaan systems. User Store does not store biometric data.",
    officialAuthority:
      "Ministry of Electronics & Information Technology (MeitY) / Department of Pension",
    officialPortalRef: {
      label: "Jeevan Pramaan Official Portal",
      url: "https://jeevanpramaan.gov.in/",
      authority: "Government of India",
    },
    safetyNotice: SAFETY_NOTICE_TEXT,
    faqs: [
      {
        question: "When should pensioners submit Jeevan Pramaan?",
        answer:
          "Pensioners generally submit life certificates annually in November (or October for senior pensioners aged 80+) to maintain uninterrupted pension disbursal.",
      },
      {
        question: "Does the pensioner have to be physically present?",
        answer:
          "Yes. Biometric fingerprint scan or facial recognition requires the physical presence of the pensioner.",
      },
    ],
    relatedServiceSlugs: [
      "pension-status-assistance",
      "pension-application-guidance",
      "atal-pension-yojana",
    ],
    searchKeywords:
      "jeevan pramaan digital life certificate dlc ppo pension certificate meity biometric",
    verificationStatus: "verified",
    sourceReferences: ["https://jeevanpramaan.gov.in/"],
    lastVerifiedDate: "2026-12-13",
    is_active: true,
  },
  {
    id: 619,
    slug: "pension-application-guidance",
    name: "Pension Application Guidance",
    shortTitle: "Pension Application Help",
    categoryCode: "banking",
    categoryName: "Banking & Utility Help",
    subCategory: "pension_services",
    subCategoryLabel: "Pension Services",
    iconKey: "pension",
    description:
      "Documentation support and checklist guidance for superannuation, family pension, or disability pension applications.",
    purpose:
      "Assists retiring employees and eligible dependents with organizing service verification, Form 5/Form 7, and joint photograph records.",
    eligibility: [
      "Retiring central/state employees, surviving spouses, or dependent family members.",
    ],
    preparationRequirements: [
      "Service Book copy / Retirement Order / Death Certificate (for family pension)",
      "Identity Proof (Aadhaar Card, Voter ID, PAN Card)",
      "Bank Account details (Joint or Single pension savings account)",
      "Joint passport-size photographs of retiree and spouse",
      "Nomination forms (Form A / Form 5)",
    ],
    preparationSummary:
      "Retirement orders, service records, Aadhaar, joint photographs, and nomination forms.",
    assistanceSteps: [
      "Review official pension application guidelines based on the department (Assam state or central).",
      "Organize required nomination, commutation, and medical fitness certificates.",
      "Prepare application forms for submission to the concerned drawing & disbursing officer (DDO).",
    ],
    charges: {
      officialFee: "₹0 official fee for government pension application forms.",
      storeAssistanceCharge: STORE_PRICING_FALLBACK,
    },
    processingTime: "Depends on departmental processing and Treasury audit clearance.",
    officialAuthority: "Directorate of Pension, Government of Assam / CPAO",
    officialPortalRef: {
      label: "Assam Sewa Setu Pension Portal",
      url: "https://sewasetu.assam.gov.in/",
      authority: "Government of Assam",
    },
    faqs: [
      {
        question: "What documents are required for Family Pension?",
        answer:
          "Death certificate of the deceased pensioner, family member certificate, Aadhaar and bank details of spouse, and non-remarriage declaration.",
      },
    ],
    relatedServiceSlugs: [
      "jeevan-pramaan",
      "pension-status-assistance",
      "atal-pension-yojana",
    ],
    searchKeywords:
      "pension application guidance family pension superannuation ppo form 5 assam sewa setu",
    verificationStatus: "verified",
    sourceReferences: ["https://sewasetu.assam.gov.in/"],
    lastVerifiedDate: "2026-12-13",
    is_active: true,
  },
  {
    id: 620,
    slug: "pension-status-assistance",
    name: "Pension Status Assistance",
    shortTitle: "Track Pension Status",
    categoryCode: "banking",
    categoryName: "Banking & Utility Help",
    subCategory: "pension_services",
    subCategoryLabel: "Pension Services",
    iconKey: "status",
    description:
      "Assisted tracking of PPO (Pension Payment Order) generation, revised pension orders, and treasury clearance status.",
    purpose:
      "Enables pensioners and nominees to check file progress and resolve pending document queries with disbursing authorities.",
    eligibility: [
      "Pension applicants with a valid file reference, application number, or PPO number.",
    ],
    preparationRequirements: [
      "Application Reference Number or PPO Number",
      "Date of retirement and employee ID (where applicable)",
    ],
    preparationSummary: "Pension application number or PPO number.",
    assistanceSteps: [
      "Lookup pension case tracking on Assam Sewa Setu / Central CPAO portal.",
      "Check current stage of verification (DDO audit, AG Assam authorization, or Bank credit).",
      "Print official status report for follow-up with the pension office.",
    ],
    charges: {
      officialFee: "₹0 official fee for online status tracking.",
      storeAssistanceCharge: STORE_PRICING_FALLBACK,
    },
    processingTime: "Immediate lookup (typically 2 to 3 minutes).",
    officialAuthority: "Central Pension Accounting Office (CPAO) / Assam State Treasury",
    officialPortalRef: {
      label: "Assam Sewa Setu Portal",
      url: "https://sewasetu.assam.gov.in/",
      authority: "Government of Assam",
    },
    faqs: [
      {
        question: "Can I track state pension status online in Assam?",
        answer:
          "Yes, pension applications processed through Sewa Setu or Kritagyata can be tracked online with your application reference.",
      },
    ],
    relatedServiceSlugs: [
      "jeevan-pramaan",
      "pension-application-guidance",
      "atal-pension-yojana",
    ],
    searchKeywords:
      "pension status check track ppo cpao kritagyata sewa setu assam pension payment order",
    verificationStatus: "verified",
    sourceReferences: ["https://sewasetu.assam.gov.in/"],
    lastVerifiedDate: "2026-12-13",
    is_active: true,
  },
  {
    id: 621,
    slug: "atal-pension-yojana",
    name: "Atal Pension Yojana Guidance",
    shortTitle: "Atal Pension (APY)",
    categoryCode: "banking",
    categoryName: "Banking & Utility Help",
    subCategory: "pension_services",
    subCategoryLabel: "Pension Services",
    iconKey: "pension",
    description:
      "Informational guidance regarding entry age criteria (18–40 years), monthly contribution slabs, and guaranteed pension amounts under APY.",
    purpose:
      "Helps unorganized sector workers understand pension options and prepare subscriber registration forms for their bank branches.",
    eligibility: [
      "Indian citizens aged between 18 and 40 years holding a savings bank account.",
      "Must not be an income taxpayer (as per recent government amendments).",
    ],
    preparationRequirements: [
      "Savings Bank Account Number and Branch IFSC",
      "Aadhaar Card (for subscriber and spouse)",
      "Nominee details and relationship proof",
      "Active mobile number for SMS alerts",
    ],
    preparationSummary:
      "Savings bank details, Aadhaar, nominee information, and active mobile number.",
    assistanceSteps: [
      "Calculate monthly contribution amount based on joining age and desired pension (₹1,000 to ₹5,000/month).",
      "Help fill the standardized APY subscriber registration form.",
      "Submit the mandate to your bank branch for automated monthly auto-debit.",
      "Receive APY PRAN (Permanent Retirement Account Number) card confirmation.",
    ],
    charges: {
      officialFee:
        "Monthly auto-debit contribution based on age and chosen pension slab (e.g., ₹42 to ₹210/month at age 18).",
      storeAssistanceCharge: STORE_PRICING_FALLBACK,
    },
    processingTime: "Branch processing typically completed within 3 to 5 working days.",
    officialAuthority: "Pension Fund Regulatory and Development Authority (PFRDA)",
    officialPortalRef: {
      label: "PFRDA Official Portal",
      url: "https://www.pfrda.org.in/",
      authority: "Pension Fund Regulatory and Development Authority",
    },
    safetyNotice: SAFETY_NOTICE_TEXT,
    faqs: [
      {
        question: "What is the minimum pension guaranteed under APY?",
        answer:
          "APY guarantees a monthly pension of ₹1,000, ₹2,000, ₹3,000, ₹4,000, or ₹5,000 after attaining the age of 60 years.",
      },
      {
        question: "Can an income taxpayer join APY?",
        answer:
          "Under current government rules effective October 2022, citizens who are or have been income tax payers are not eligible to join APY.",
      },
    ],
    relatedServiceSlugs: [
      "jeevan-pramaan",
      "jan-dhan-yojana",
      "pmjjby-guidance",
    ],
    searchKeywords:
      "atal pension yojana apy pfrda pension unorganized workers contribution pran",
    verificationStatus: "verified",
    sourceReferences: ["https://www.pfrda.org.in/"],
    lastVerifiedDate: "2026-12-13",
    is_active: true,
  },

  // ==========================================
  // 6. INSURANCE & FINANCIAL SCHEMES
  // ==========================================
  {
    id: 622,
    slug: "jan-dhan-yojana",
    name: "Pradhan Mantri Jan Dhan Yojana Guidance",
    shortTitle: "PM Jan Dhan (PMJDY)",
    categoryCode: "banking",
    categoryName: "Banking & Utility Help",
    subCategory: "insurance_schemes",
    subCategoryLabel: "Insurance & Financial Schemes",
    iconKey: "insurance",
    description:
      "Guidance on opening zero-balance PMJDY bank accounts, RuPay debit card benefits, accident insurance, and overdraft eligibility.",
    purpose:
      "Helps unbanked individuals prepare documentation for zero-minimum-balance accounts with social security coverage.",
    eligibility: [
      "Any Indian citizen aged 10+ without an existing basic savings account.",
    ],
    preparationRequirements: [
      "Aadhaar Card (or Voter ID, NREGA job card, or driving licence)",
      "Recent passport-size colour photograph",
      "Active mobile number",
    ],
    preparationSummary: "Aadhaar Card, 1 passport photograph, and mobile number.",
    assistanceSteps: [
      "Review eligibility for PMJDY zero-balance account opening.",
      "Assist in preparing the official PMJDY account opening application.",
      "Guide applicant on branch submission and RuPay card issuance.",
      "Explain terms for ₹2 Lakh RuPay accidental insurance cover and overdraft facility.",
    ],
    charges: {
      officialFee: "₹0 official account opening fee and zero minimum balance requirement.",
      storeAssistanceCharge: STORE_PRICING_FALLBACK,
    },
    processingTime: "Branch processing typically completed within 3 to 7 working days.",
    officialAuthority:
      "Department of Financial Services, Ministry of Finance, Government of India",
    officialPortalRef: {
      label: "PM Jan Dhan Yojana Portal",
      url: "https://pmjdy.gov.in/",
      authority: "Department of Financial Services",
    },
    safetyNotice: SAFETY_NOTICE_TEXT,
    faqs: [
      {
        question: "Does PMJDY require a minimum balance?",
        answer:
          "No. PMJDY accounts are zero-balance accounts with no minimum balance maintenance charges.",
      },
    ],
    relatedServiceSlugs: [
      "bank-account-opening",
      "pmjjby-guidance",
      "pmsby-guidance",
    ],
    searchKeywords:
      "pm jan dhan yojana pmjdy zero balance account rupay card insurance overdraft",
    verificationStatus: "verified",
    sourceReferences: ["https://pmjdy.gov.in/"],
    lastVerifiedDate: "2026-12-13",
    is_active: true,
  },
  {
    id: 623,
    slug: "pmjjby-guidance",
    name: "Pradhan Mantri Jeevan Jyoti Bima Yojana Guidance",
    shortTitle: "PM Jeevan Jyoti (PMJJBY)",
    categoryCode: "banking",
    categoryName: "Banking & Utility Help",
    subCategory: "insurance_schemes",
    subCategoryLabel: "Insurance & Financial Schemes",
    iconKey: "insurance",
    description:
      "Informational guidance on ₹2 Lakh renewable term life insurance coverage (₹436 annual premium) for savings account holders aged 18–50.",
    purpose:
      "Explains enrollment criteria, auto-debit consent, nominee registration, and claim submission procedures for families.",
    eligibility: [
      "Savings bank account holders aged 18 to 50 years with an active auto-debit mandate.",
    ],
    preparationRequirements: [
      "Savings Bank Account Passbook copy showing account number and IFSC",
      "Aadhaar Card",
      "Nominee details (Name, relationship, date of birth, and ID proof)",
    ],
    preparationSummary:
      "Savings account passbook copy, Aadhaar card, and nominee details.",
    assistanceSteps: [
      "Verify age eligibility (18–50 years) and active savings account status.",
      "Assist in filling the PMJJBY auto-debit consent form.",
      "Submit the consent mandate to your bank branch.",
      "Collect certificate of insurance or account statement showing auto-debit.",
    ],
    charges: {
      officialFee: "₹436 per annum official premium (auto-debited by bank annually).",
      storeAssistanceCharge: STORE_PRICING_FALLBACK,
    },
    processingTime: "Branch enrollment typically confirmed within 24 to 48 hours.",
    officialAuthority: "Department of Financial Services, Ministry of Finance",
    officialPortalRef: {
      label: "Jan Suraksha Portal",
      url: "https://jansuraksha.gov.in/",
      authority: "Department of Financial Services",
    },
    safetyNotice: SAFETY_NOTICE_TEXT,
    faqs: [
      {
        question: "What is the death benefit under PMJJBY?",
        answer:
          "In the unfortunate event of the subscriber's death due to any cause, ₹2,00,000 is paid to the registered nominee.",
      },
    ],
    relatedServiceSlugs: [
      "pmsby-guidance",
      "jan-dhan-yojana",
      "atal-pension-yojana",
    ],
    searchKeywords:
      "pmjjby jeevan jyoti bima yojana life insurance 436 premium 2 lakh cover jan suraksha",
    verificationStatus: "verified",
    sourceReferences: ["https://jansuraksha.gov.in/"],
    lastVerifiedDate: "2026-12-13",
    is_active: true,
  },
  {
    id: 624,
    slug: "pmsby-guidance",
    name: "Pradhan Mantri Suraksha Bima Yojana Guidance",
    shortTitle: "PM Suraksha Bima (PMSBY)",
    categoryCode: "banking",
    categoryName: "Banking & Utility Help",
    subCategory: "insurance_schemes",
    subCategoryLabel: "Insurance & Financial Schemes",
    iconKey: "insurance",
    description:
      "Informational guidance on ₹2 Lakh accidental death and disability insurance cover (₹20 annual premium) for individuals aged 18–70.",
    purpose:
      "Assists account holders in understanding accidental risk protection and submitting enrollment mandates to their bank branches.",
    eligibility: [
      "Savings bank account holders aged 18 to 70 years with an active auto-debit mandate.",
    ],
    preparationRequirements: [
      "Savings Bank Account Passbook copy",
      "Aadhaar Card",
      "Nominee details and relationship proof",
    ],
    preparationSummary: "Bank account copy, Aadhaar card, and nominee details.",
    assistanceSteps: [
      "Verify subscriber age (18–70 years) and auto-debit consent.",
      "Help complete the standardized PMSBY enrollment mandate.",
      "Submit the mandate to your bank branch.",
      "Check that ₹20 annual premium is successfully debited in May/June.",
    ],
    charges: {
      officialFee: "₹20 per annum official premium (auto-debited by bank annually).",
      storeAssistanceCharge: STORE_PRICING_FALLBACK,
    },
    processingTime: "Branch enrollment typically confirmed within 24 to 48 hours.",
    officialAuthority: "Department of Financial Services, Ministry of Finance",
    officialPortalRef: {
      label: "Jan Suraksha Portal",
      url: "https://jansuraksha.gov.in/",
      authority: "Department of Financial Services",
    },
    safetyNotice: SAFETY_NOTICE_TEXT,
    faqs: [
      {
        question: "What is the insurance coverage under PMSBY?",
        answer:
          "₹2,00,000 for accidental death or total permanent disability, and ₹1,00,000 for partial permanent disability.",
      },
    ],
    relatedServiceSlugs: [
      "pmjjby-guidance",
      "jan-dhan-yojana",
      "govt-insurance-assistance",
    ],
    searchKeywords:
      "pmsby suraksha bima yojana accidental insurance 20 premium 2 lakh cover jan suraksha",
    verificationStatus: "verified",
    sourceReferences: ["https://jansuraksha.gov.in/"],
    lastVerifiedDate: "2026-12-13",
    is_active: true,
  },
  {
    id: 625,
    slug: "govt-insurance-assistance",
    name: "Government Insurance Scheme Assistance",
    shortTitle: "Govt Insurance Overview",
    categoryCode: "banking",
    categoryName: "Banking & Utility Help",
    subCategory: "insurance_schemes",
    subCategoryLabel: "Insurance & Financial Schemes",
    iconKey: "insurance",
    description:
      "Comparative informational overview of micro-insurance, Postal Life Insurance (PLI / RPLI), and crop insurance schemes.",
    purpose:
      "Provides structured information to help citizens identify relevant government-backed insurance schemes for family security.",
    eligibility: ["Citizens and rural residents seeking social security insurance."],
    preparationRequirements: [
      "Aadhaar Card and proof of age",
      "Savings account or post office savings account details",
    ],
    preparationSummary: "Aadhaar Card and bank/post office account details.",
    assistanceSteps: [
      "Compare benefits, premium rates, and eligibility across PMJJBY, PMSBY, and Postal Life Insurance.",
      "Understand claim filing procedures and required medical / FIR / death certificates.",
      "Download official claim application forms.",
    ],
    charges: {
      officialFee: "Varies by selected insurance product.",
      storeAssistanceCharge: STORE_PRICING_FALLBACK,
    },
    processingTime: "Immediate informational guidance.",
    officialAuthority: "Ministry of Finance & IRDAI",
    officialPortalRef: {
      label: "Jan Suraksha Portal",
      url: "https://jansuraksha.gov.in/",
      authority: "Department of Financial Services",
    },
    safetyNotice: SAFETY_NOTICE_TEXT,
    faqs: [
      {
        question: "Can I hold both PMJJBY and PMSBY together?",
        answer:
          "Yes. Holding both schemes provides comprehensive term life (₹436/yr) and accidental protection (₹20/yr).",
      },
    ],
    relatedServiceSlugs: [
      "pmjjby-guidance",
      "pmsby-guidance",
      "jan-dhan-yojana",
    ],
    searchKeywords:
      "government insurance scheme assistance social security pli rpli micro insurance claim",
    verificationStatus: "verified",
    sourceReferences: ["https://jansuraksha.gov.in/"],
    lastVerifiedDate: "2026-12-13",
    is_active: true,
  },

  // ==========================================
  // 7. OTHER UTILITY SERVICES
  // ==========================================
  {
    id: 626,
    slug: "water-bill-assistance",
    name: "Water Bill Assistance",
    shortTitle: "Water Bill Help",
    categoryCode: "banking",
    categoryName: "Banking & Utility Help",
    subCategory: "other_utilities",
    subCategoryLabel: "Other Utility Services",
    iconKey: "water",
    description:
      "Assistance with viewing water supply connection bills, meter tariff charges, and online payment navigation for municipal water supplies.",
    purpose:
      "Helps municipal water consumers review consumption bills and access authorized payment portals with receipt printouts.",
    eligibility: [
      "Residential and commercial piped water consumers under Guwahati Jal Board or local municipal water boards in Assam.",
    ],
    preparationRequirements: [
      "Consumer Number / Consumer ID from previous water bill",
      "Holding number or municipal ward number",
    ],
    preparationSummary: "Water consumer ID or municipal holding number.",
    assistanceSteps: [
      "Provide your municipal water supply Consumer ID.",
      "Look up current water tariff dues and consumption readings.",
      "Guide payment through authorized municipal / Sewa Setu portal.",
      "Print official payment receipt.",
    ],
    charges: {
      officialFee: "Actual water tariff amount as billed by the municipal water authority.",
      storeAssistanceCharge: STORE_PRICING_FALLBACK,
    },
    processingTime: "Immediate lookup and payment guidance.",
    officialAuthority: "Guwahati Municipal Corporation (GMC) / Water Supply Authorities",
    officialPortalRef: {
      label: "GMC Portal",
      url: "https://gmc.assam.gov.in/",
      authority: "Guwahati Municipal Corporation",
    },
    faqs: [
      {
        question: "Which water supply boards are covered?",
        answer:
          "We assist with bills for Guwahati Jal Board (GMDW&SB), GMC piped water, and urban water supply divisions across Assam.",
      },
    ],
    relatedServiceSlugs: [
      "municipal-bill-assistance",
      "property-tax-assistance",
      "electricity-bill-payment",
    ],
    searchKeywords:
      "water bill assistance guwahati jal board gmc water supply payment receipt assam",
    verificationStatus: "verified",
    sourceReferences: ["https://gmc.assam.gov.in/"],
    lastVerifiedDate: "2026-12-13",
    is_active: true,
  },
  {
    id: 627,
    slug: "municipal-bill-assistance",
    name: "Municipal Bill Assistance",
    shortTitle: "Municipal Bill Help",
    categoryCode: "banking",
    categoryName: "Banking & Utility Help",
    subCategory: "other_utilities",
    subCategoryLabel: "Other Utility Services",
    iconKey: "utility",
    description:
      "Guidance for checking municipal trade licenses, municipal cess, sanitation fee assessments, and official payment receipts.",
    purpose:
      "Assists local shopkeepers and residents in complying with municipal notices and obtaining official verification records.",
    eligibility: [
      "Urban residents, property owners, and business owners within municipal board limits.",
    ],
    preparationRequirements: [
      "Holding Number or Trade License Number",
      "Municipal Ward Number and Zone",
    ],
    preparationSummary: "Holding number or municipal trade license reference.",
    assistanceSteps: [
      "Look up pending municipal dues on the official urban portal.",
      "Review breakdown of sanitation, trade, or civic charges.",
      "Complete payment via official portal and print transaction challan.",
    ],
    charges: {
      officialFee: "Actual municipal fee assessed by the concerned municipal board.",
      storeAssistanceCharge: STORE_PRICING_FALLBACK,
    },
    processingTime: "Immediate lookup and challan printing.",
    officialAuthority: "Guwahati Municipal Corporation (GMC) / Assam Urban Development",
    officialPortalRef: {
      label: "GMC Portal",
      url: "https://gmc.assam.gov.in/",
      authority: "Guwahati Municipal Corporation",
    },
    faqs: [
      {
        question: "Can I pay municipal trade license fees online?",
        answer:
          "Yes, we guide business owners through the official GMC / Sewa Setu portal for trade license renewal.",
      },
    ],
    relatedServiceSlugs: [
      "property-tax-assistance",
      "water-bill-assistance",
      "utility-complaint-guidance",
    ],
    searchKeywords:
      "municipal bill trade license gmc sanitation fee urban cess guwahati assam",
    verificationStatus: "verified",
    sourceReferences: ["https://gmc.assam.gov.in/"],
    lastVerifiedDate: "2026-12-13",
    is_active: true,
  },
  {
    id: 628,
    slug: "property-tax-assistance",
    name: "Property Tax Assistance",
    shortTitle: "Property Tax Help",
    categoryCode: "banking",
    categoryName: "Banking & Utility Help",
    subCategory: "other_utilities",
    subCategoryLabel: "Other Utility Services",
    iconKey: "utility",
    description:
      "Assisted property holding number lookup, assessment record verification, and official online property tax payment guidance.",
    purpose:
      "Helps property owners verify current assessments, understand rebate deadlines, and download official municipal tax receipts.",
    eligibility: [
      "Owners of residential, commercial, or vacant plots within municipal jurisdiction in Assam.",
    ],
    preparationRequirements: [
      "Holding Number / Assessment Number",
      "Owner's Name and Ward Number",
      "Previous Property Tax Receipt copy (if available)",
    ],
    preparationSummary: "Holding number, ward number, and previous tax receipt.",
    assistanceSteps: [
      "Search property details by holding number or owner name on the official portal.",
      "Verify annual valuation, current demand, and early payment rebate discounts.",
      "Navigate to authorized municipal payment gateway.",
      "Download and print official Property Tax Assessment & Payment Receipt.",
    ],
    charges: {
      officialFee: "Actual property tax assessed by the municipal corporation.",
      storeAssistanceCharge: STORE_PRICING_FALLBACK,
    },
    processingTime: "Immediate lookup and receipt generation.",
    officialAuthority: "Guwahati Municipal Corporation (GMC) / Assam Urban Development",
    officialPortalRef: {
      label: "GMC Portal",
      url: "https://gmc.assam.gov.in/",
      authority: "Guwahati Municipal Corporation",
    },
    faqs: [
      {
        question: "Is there an early payment discount on property tax?",
        answer:
          "Yes. GMC and most Assam municipal corporations offer early-bird rebates (typically up to 10%) if paid within the first quarter of the financial year.",
      },
    ],
    relatedServiceSlugs: [
      "municipal-bill-assistance",
      "water-bill-assistance",
      "utility-complaint-guidance",
    ],
    searchKeywords:
      "property tax gmc holding number assessment tax receipt municipal tax guwahati assam",
    verificationStatus: "verified",
    sourceReferences: ["https://gmc.assam.gov.in/"],
    lastVerifiedDate: "2026-12-13",
    is_active: true,
  },
  {
    id: 629,
    slug: "utility-complaint-guidance",
    name: "Utility Complaint Registration Guidance",
    shortTitle: "Utility Complaint Help",
    categoryCode: "banking",
    categoryName: "Banking & Utility Help",
    subCategory: "other_utilities",
    subCategoryLabel: "Other Utility Services",
    iconKey: "complaint",
    description:
      "Guidance for lodging formal civic complaints regarding streetlights, drainage, garbage clearance, or water supply disruption.",
    purpose:
      "Connects citizens with official municipal helplines, Sewa Setu grievance portals, and public grievance tracking mechanisms.",
    eligibility: [
      "Residents facing civic or municipal utility service issues.",
    ],
    preparationRequirements: [
      "Location address, ward number, and landmark",
      "Brief description of the civic problem",
      "Photographs of the issue (optional, for upload on civic grievance portals)",
    ],
    preparationSummary: "Location, ward number, and description of the issue.",
    assistanceSteps: [
      "Identify the responsible department (GMC, PWD, or PHE).",
      "Assist citizen in registering the complaint on the Sewa Setu / GMC grievance desk.",
      "Obtain official Grievance Docket Number for status tracking.",
    ],
    charges: {
      officialFee: "₹0 official fee for lodging municipal civic complaints.",
      storeAssistanceCharge: STORE_PRICING_FALLBACK,
    },
    processingTime: "Immediate complaint registration and docket issuance.",
    officialAuthority: "Assam Sewa Setu / Respective Municipal Boards",
    officialPortalRef: {
      label: "Assam Sewa Setu Grievance Portal",
      url: "https://sewasetu.assam.gov.in/",
      authority: "Government of Assam",
    },
    faqs: [
      {
        question: "How do I track my registered municipal grievance?",
        answer:
          "You can track the status on the official Sewa Setu portal or municipal website using the unique Grievance Tracking ID.",
      },
    ],
    relatedServiceSlugs: [
      "municipal-bill-assistance",
      "property-tax-assistance",
      "electricity-complaint-guidance",
    ],
    searchKeywords:
      "utility complaint grievance sewa setu gmc civic issue street light drainage garbage assam",
    verificationStatus: "verified",
    sourceReferences: ["https://sewasetu.assam.gov.in/"],
    lastVerifiedDate: "2026-12-13",
    is_active: true,
  },
];

// Proposed Banking & Utility catalog entries requiring specific client authorization
// Kept strictly unpublished (is_active: false) until formal banking correspondent / licensing approval.
export const proposedBankingUtilityCatalogEntries: BankingUtilityServiceDetail[] = [
  {
    id: 931,
    slug: "aeps-cash-service",
    name: "Aadhaar Enabled Payment System (AePS) Assistance",
    shortTitle: "AePS Cash Service",
    categoryCode: "banking",
    categoryName: "Banking & Utility Help",
    subCategory: "banking_assistance",
    subCategoryLabel: "Banking Assistance",
    iconKey: "bank",
    description:
      "Proposed cash withdrawal, deposit, and balance enquiry service via AePS biometric terminals. Requires authorized Banking Correspondent accreditation.",
    purpose:
      "Proposed direct financial transaction service pending client licensing.",
    eligibility: ["Aadhaar-linked bank account holders."],
    preparationRequirements: ["Aadhaar number and biometric presence."],
    preparationSummary: "Aadhaar and biometric presence.",
    assistanceSteps: ["Pending client authorization."],
    charges: {
      officialFee: "₹0 official AePS basic withdrawal fee.",
      storeAssistanceCharge: STORE_PRICING_FALLBACK,
    },
    processingTime: "Instant upon terminal deployment.",
    officialAuthority: "National Payments Corporation of India (NPCI)",
    faqs: [],
    relatedServiceSlugs: ["bank-account-opening"],
    searchKeywords: "aeps cash withdrawal deposit biometric atm",
    verificationStatus: "pending_client_confirmation",
    sourceReferences: ["https://www.npci.org.in/"],
    lastVerifiedDate: "2026-12-13",
    is_active: false,
  },
  {
    id: 932,
    slug: "micro-atm-service",
    name: "Micro-ATM Card Swiping Service",
    shortTitle: "Micro-ATM Service",
    categoryCode: "banking",
    categoryName: "Banking & Utility Help",
    subCategory: "banking_assistance",
    subCategoryLabel: "Banking Assistance",
    iconKey: "bank",
    description:
      "Proposed debit card cash withdrawal and mini-statement service via handheld POS terminal. Requires banking correspondent terminal registration.",
    purpose:
      "Proposed local ATM alternative pending hardware deployment.",
    eligibility: ["Valid debit card holders."],
    preparationRequirements: ["Bank debit card and PIN."],
    preparationSummary: "Debit card and PIN.",
    assistanceSteps: ["Pending client authorization."],
    charges: {
      officialFee: "As per bank debit card guidelines.",
      storeAssistanceCharge: STORE_PRICING_FALLBACK,
    },
    processingTime: "Instant.",
    officialAuthority: "National Payments Corporation of India (NPCI)",
    faqs: [],
    relatedServiceSlugs: ["bank-account-opening"],
    searchKeywords: "micro atm debit card swipe pos withdrawal",
    verificationStatus: "pending_client_confirmation",
    sourceReferences: ["https://www.npci.org.in/"],
    lastVerifiedDate: "2026-12-13",
    is_active: false,
  },
  {
    id: 933,
    slug: "loan-application-processing",
    name: "Personal & Mudra Loan Processing",
    shortTitle: "Loan Processing Help",
    categoryCode: "banking",
    categoryName: "Banking & Utility Help",
    subCategory: "banking_assistance",
    subCategoryLabel: "Banking Assistance",
    iconKey: "bank",
    description:
      "Proposed loan application origination for PMMY (Mudra) and personal loans. Requires official bank DSA accreditation.",
    purpose:
      "Assists micro-entrepreneurs in applying for business loans.",
    eligibility: ["Eligible small business owners."],
    preparationRequirements: ["ITR, GST, and bank statements."],
    preparationSummary: "Business documents and bank statements.",
    assistanceSteps: ["Pending client authorization."],
    charges: {
      officialFee: "Bank processing fee.",
      storeAssistanceCharge: STORE_PRICING_FALLBACK,
    },
    processingTime: "Pending licensing.",
    officialAuthority: "Ministry of Finance (PMMY)",
    faqs: [],
    relatedServiceSlugs: ["bank-account-opening"],
    searchKeywords: "mudra loan personal loan pmmy dsa application",
    verificationStatus: "pending_client_confirmation",
    sourceReferences: ["https://www.mudra.org.in/"],
    lastVerifiedDate: "2026-12-13",
    is_active: false,
  },
];

export function getActiveBankingUtilityServices(): BankingUtilityServiceDetail[] {
  return bankingUtilityServicesList.filter((service) => service.is_active);
}

export function getBankingUtilityServiceBySlug(
  slug: string,
): BankingUtilityServiceDetail | undefined {
  if (!slug) return undefined;
  const normalized = slug.trim().toLowerCase();
  return bankingUtilityServicesList.find(
    (service) => service.is_active && service.slug.toLowerCase() === normalized,
  );
}

export function getRelatedBankingUtilityServices(
  currentService: BankingUtilityServiceDetail,
  limit = 3,
): BankingUtilityServiceDetail[] {
  const active = getActiveBankingUtilityServices();
  const directMatches = currentService.relatedServiceSlugs
    .map((slug) => active.find((s) => s.slug === slug))
    .filter(
      (s): s is BankingUtilityServiceDetail =>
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

export function filterBankingUtilityServices(
  subCategoryCode: string,
  searchQuery: string,
): BankingUtilityServiceDetail[] {
  let list = getActiveBankingUtilityServices();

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
        ...(s.providerOptions ?? []),
      ]
        .join(" ")
        .toLowerCase();

      return qTokens.every((token) => haystack.includes(token));
    });
  }

  return list;
}
