export type CscSubCategoryCode = "certificates" | "portals_schemes";

export type ServiceVerificationStatus =
  | "verified"
  | "partial"
  | "pending_client_confirmation";

export interface ServiceFaqItem {
  question: string;
  answer: string;
}

export interface ServiceFeeStructure {
  governmentFee: string;
  storeAssistanceCharge: string;
  notes?: string;
}

export interface ServicePortalReference {
  label: string;
  url: string;
  authority: string;
}

export interface CscServiceDetail {
  id: number;
  slug: string;
  name: string;
  shortTitle: string;
  categoryCode: "csc";
  categoryName: string;
  subCategory: CscSubCategoryCode;
  subCategoryLabel: string;
  iconKey:
    | "income"
    | "residence"
    | "caste"
    | "edistrict"
    | "welfare"
    | "birth"
    | "death"
    | "employment"
    | "forms";
  description: string;
  purpose: string;
  eligibility: string[];
  eligibilityNote: string;
  requiredDocuments: string[];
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

export interface CscSubCategoryOption {
  code: "" | CscSubCategoryCode;
  label: string;
}

export const CSC_SUB_CATEGORIES: CscSubCategoryOption[] = [
  { code: "", label: "All CSC Services" },
  { code: "certificates", label: "Certificates" },
  { code: "portals_schemes", label: "e-District & Welfare Schemes" },
];

export const STORE_PRICING_FALLBACK = "Contact User Store for pricing.";

export function buildCscWhatsappMessage(serviceName: string): string {
  return [
    "Hello User Store,",
    "",
    `I would like assistance with ${serviceName}.`,
    "",
    "Please provide information about the required documents, applicable charges and application procedure.",
    "",
    "Thank you.",
  ].join("\n");
}

export function buildCscWhatsappUrl(
  whatsappNumber: string,
  serviceName: string,
): string {
  return `https://wa.me/${whatsappNumber}?text=${encodeURIComponent(buildCscWhatsappMessage(serviceName))}`;
}

export function formatVerificationLabel(status: ServiceVerificationStatus): string {
  if (status === "verified") return "Verified Official Workflow";
  if (status === "partial") return "Partially Verified — Confirm Details";
  return "Proposed — Pending Store Confirmation";
}

export const cscServicesList: CscServiceDetail[] = [
  {
    id: 101,
    slug: "income-certificate",
    name: "Income Certificate",
    shortTitle: "Income Certificate",
    categoryCode: "csc",
    categoryName: "CSC Government Services",
    subCategory: "certificates",
    subCategoryLabel: "Certificates",
    iconKey: "income",
    description:
      "Guided application preparation, document verification, and online submission assistance for an official Assam Income Certificate through Sewa Setu.",
    purpose:
      "Certifies annual family income for educational scholarships, fee concessions, government welfare schemes, and official financial aid applications.",
    eligibility: [
      "Applicant must be a permanent resident within the concerned revenue circle in Assam.",
      "Requires valid identity proof, current residential proof, and verifiable family income records.",
      "Parents or legal guardians apply on behalf of minor students where required.",
    ],
    eligibilityNote:
      "Final eligibility and certificate approval are determined solely by the Circle Officer / competent revenue authority.",
    requiredDocuments: [
      "Passport-size photograph of the applicant",
      "Identity proof (Aadhaar Card, Voter ID, or PAN Card)",
      "Address proof (Electricity Bill, Ration Card, or PRC)",
      "Salary slip, employer certificate, agricultural/business income proof, or local income verification report",
      "Updated land revenue receipt or local Gaon Pradhan / Ward Secretary certificate where applicable",
    ],
    requiredDocumentsSummary:
      "Photograph, Aadhaar/Voter ID, address proof, and family income proof or local authority report.",
    applicationSteps: [
      "Bring original supporting identity, address, and family income records to User Store for pre-submission review.",
      "Staff verify document clarity, scan all pages to portal specifications, and prepare the Sewa Setu application.",
      "Application details are reviewed with you before submission and payment of applicable portal fees.",
      "Receive your official Application Reference Number receipt to track Circle Officer verification.",
      "Collect the printed digitally signed certificate once approved by the issuing authority.",
    ],
    charges: {
      governmentFee:
        "Typically ₹30 statutory user charge + ₹10 online portal convenience fee on Sewa Setu (subject to portal rules).",
      storeAssistanceCharge: STORE_PRICING_FALLBACK,
      notes:
        "Government fee is separate from store scanning, printing, and form preparation charges.",
    },
    processingTime: "Typically 7 to 15 working days (Assam Sewa Setu / ARTPS).",
    processingNote:
      "Processing time depends on Circle Officer inquiry and government portal workload; approval is not guaranteed by User Store.",
    officialPortal: {
      label: "Sewa Setu Assam Official Portal",
      url: "https://sewasetu.assam.gov.in/",
      authority: "Government of Assam (ARTPS)",
    },
    faqs: [
      {
        question: "Who is eligible to apply for an Income Certificate in Assam?",
        answer:
          "Residents of Assam who need official verification of annual family income for scholarships, admissions, fee waivers, or welfare schemes may apply through their local revenue circle.",
      },
      {
        question: "Which documents should I carry when visiting User Store?",
        answer:
          "Carry a passport-size photo, Aadhaar or Voter ID, address proof (such as an electricity bill or ration card), and any available salary slip, pension proof, or local Gaon Pradhan / Ward certificate.",
      },
      {
        question: "How is the application submitted?",
        answer:
          "User Store assists you with scanning documents, completing the Sewa Setu Assam online form, and generating your Application Reference Number receipt.",
      },
      {
        question: "What are the government fee and store charges?",
        answer:
          "Government portal charges on Sewa Setu are typically ₹30 user charge plus ₹10 convenience fee. For User Store assistance charges, please contact User Store for pricing.",
      },
      {
        question: "How long does it take to receive the Income Certificate?",
        answer:
          "Under Assam Right to Public Services guidelines, Income Certificates are typically processed within 7 to 15 working days, subject to Circle Officer verification.",
      },
      {
        question: "How can I check my Income Certificate application status?",
        answer:
          "You can track the status on the Sewa Setu Assam portal using your Application Reference Number, or share your reference number with User Store on WhatsApp for assistance.",
      },
      {
        question: "Can User Store guarantee certificate approval?",
        answer:
          "No. User Store provides guided form preparation and submission support, while verification and approval rest strictly with the government authority.",
      },
    ],
    relatedServiceSlugs: [
      "residence-certificate",
      "caste-certificate",
      "e-district-services",
    ],
    searchKeywords:
      "income certificate salary annual family income scholarship fee concession sewasetu circle officer csc",
    verificationStatus: "verified",
    sourceReferences: [
      "https://sewasetu.assam.gov.in/",
      "User Store live catalogue (Income, Caste, PRC)",
    ],
    lastVerifiedDate: "2026-12-12",
    is_active: true,
  },
  {
    id: 102,
    slug: "residence-certificate",
    name: "Permanent Residence Certificate (PRC)",
    shortTitle: "Residence Certificate (PRC)",
    categoryCode: "csc",
    categoryName: "CSC Government Services",
    subCategory: "certificates",
    subCategoryLabel: "Certificates",
    iconKey: "residence",
    description:
      "Structured document checklist review, scanning, and online filing assistance for a Permanent Residence Certificate (PRC) in Assam.",
    purpose:
      "Establishes long-term domicile and permanent residence in Assam for higher education admissions, state-quota seats, and official domicile verification.",
    eligibility: [
      "Applicant or parents must satisfy Assam state permanent residency and ancestral/continuous stay criteria.",
      "Must hold verifiable educational, electoral roll, or land records linking continuous residence in Assam.",
      "Applicants seeking state-quota admissions or employment domicile proof are eligible to apply.",
    ],
    eligibilityNote:
      "District and police/revenue field verification rules apply; final approval rests with the Deputy Commissioner / Circle Officer.",
    requiredDocuments: [
      "Passport-size photograph of the applicant",
      "Proof of birth or schooling (Birth Certificate or HSLC Admit Card / Pass Certificate)",
      "Identity proof (Aadhaar Card, Voter ID, or Passport)",
      "Continuous residence proof (Land Jamabandi/Patta, legacy data, certified voter list, or parent's PRC)",
      "Local authority / Gaon Burha NOC or Ward report where applicable",
      "Self-declaration or residential affidavit if required by the district office",
    ],
    requiredDocumentsSummary:
      "Photo, birth/school certificate, Aadhaar/Voter ID, ancestral/voter/land residency proof, and local NOC.",
    applicationSteps: [
      "Visit User Store or message on WhatsApp to confirm which continuous residence and parent records apply to your case.",
      "Prepare original certificates, ancestral land or voter list documents, and local authority NOC.",
      "Staff scan documents clearly and fill out the PRC application on the Assam Sewa Setu portal.",
      "Review all family and address fields carefully before submitting and paying the official portal fee.",
      "Track field inquiry progress with your Application Reference Number and print the issued PRC once approved.",
    ],
    charges: {
      governmentFee:
        "Typically ₹100 application fee + ₹10 Court Fee Stamp / standard Sewa Setu service charges (subject to portal rules).",
      storeAssistanceCharge: STORE_PRICING_FALLBACK,
      notes:
        "Statutory PRC fees are paid toward the government application; confirm User Store assistance charges before submission.",
    },
    processingTime:
      "Typically 15 to 30 working days (subject to police and revenue verification).",
    processingNote:
      "PRC applications commonly undergo local inquiry; timelines vary by district and verification completeness.",
    officialPortal: {
      label: "Sewa Setu Assam Official Portal",
      url: "https://sewasetu.assam.gov.in/",
      authority: "Government of Assam (ARTPS)",
    },
    faqs: [
      {
        question: "Who needs a Permanent Residence Certificate (PRC)?",
        answer:
          "Students applying for state-quota college admissions, scholarships, or jobs requiring Assam domicile verification commonly require a PRC.",
      },
      {
        question: "What residency documents are typically required for PRC?",
        answer:
          "Applicants usually need birth or HSLC school records, identity proof, continuous residence records such as land Jamabandi or old voter lists, parent's PRC if available, and a local Gaon Burha or Ward NOC.",
      },
      {
        question: "How do I apply for PRC with User Store assistance?",
        answer:
          "User Store checks your document bundle, scans all supporting pages in the prescribed format, completes the Sewa Setu online form, and provides your tracking receipt.",
      },
      {
        question: "What is the fee for a Permanent Residence Certificate?",
        answer:
          "Sewa Setu PRC applications typically carry a ₹100 application fee plus ₹10 Court Fee Stamp and portal charges. Contact User Store for pricing regarding store form and scanning assistance.",
      },
      {
        question: "How long does PRC verification take?",
        answer:
          "PRC usually takes around 15 to 30 working days because it involves local revenue and police verification.",
      },
      {
        question: "How do I track my PRC application after submission?",
        answer:
          "Use the Application Reference Number printed on your Sewa Setu acknowledgement slip on the official portal, or message User Store for guidance.",
      },
    ],
    relatedServiceSlugs: [
      "income-certificate",
      "caste-certificate",
      "e-district-services",
    ],
    searchKeywords:
      "permanent residence certificate prc domicile residential proof assam sewasetu jamabandi voter list",
    verificationStatus: "verified",
    sourceReferences: [
      "https://sewasetu.assam.gov.in/",
      "User Store live catalogue (Income, Caste, PRC)",
    ],
    lastVerifiedDate: "2026-12-12",
    is_active: true,
  },
  {
    id: 103,
    slug: "caste-certificate",
    name: "Caste Certificate",
    shortTitle: "Caste Certificate",
    categoryCode: "csc",
    categoryName: "CSC Government Services",
    subCategory: "certificates",
    subCategoryLabel: "Certificates",
    iconKey: "caste",
    description:
      "End-to-end form filling, lineage document organization, and Sewa Setu submission support for SC, ST, OBC, and MOBC Caste Certificates.",
    purpose:
      "Provides official recognition of Scheduled Caste (SC), Scheduled Tribe (ST), Other Backward Class (OBC), or MOBC status for education, reservations, and welfare benefits.",
    eligibility: [
      "Applicant must be a resident of Assam belonging to a notified SC, ST, OBC, or MOBC community.",
      "Requires documentary proof linking the applicant's family lineage to an eligible community.",
      "Parents or guardians may apply for minors using family lineage records.",
    ],
    eligibilityNote:
      "Community eligibility and verification are governed strictly by Government of Assam notifications and competent issuing officers.",
    requiredDocuments: [
      "Passport-size photograph of the applicant",
      "Date of birth proof (Birth Certificate, School Admit Card, or Aadhaar Card)",
      "Residence proof (PRC, Voter ID, Ration Card, or Electricity Bill)",
      "Father's or ancestor's Caste Certificate / legacy lineage records",
      "Recommendation certificate from authorized Caste Association, Gaon Pradhan, or Ward Commissioner (where father's certificate is unavailable)",
    ],
    requiredDocumentsSummary:
      "Photo, birth proof, residence proof, father's caste certificate or lineage proof, and community recommendation.",
    applicationSteps: [
      "Confirm community category (SC, ST, OBC, or MOBC) and check family lineage records at User Store.",
      "Gather identity, residence, and paternal caste or authorized community recommendation documents.",
      "User Store staff scan and upload the documents and fill out the Sewa Setu Caste Certificate form accurately.",
      "Review applicant and parent details before submission and receive the Application Reference Number.",
      "Track status until approval and print the digitally signed Caste Certificate at User Store.",
    ],
    charges: {
      governmentFee:
        "Typically ₹30 to ₹40 standard online processing and portal convenience charges on Sewa Setu (subject to portal rules).",
      storeAssistanceCharge: STORE_PRICING_FALLBACK,
      notes:
        "OBC Non-Creamy Layer (NCL) applications require separate income verification.",
    },
    processingTime: "Typically 7 to 15 working days (Assam Sewa Setu / ARTPS).",
    processingNote:
      "Timelines vary depending on local circle verification and completeness of lineage records.",
    officialPortal: {
      label: "Sewa Setu Assam Official Portal",
      url: "https://sewasetu.assam.gov.in/",
      authority: "Government of Assam (ARTPS)",
    },
    faqs: [
      {
        question: "Which categories are covered under Caste Certificate assistance?",
        answer:
          "User Store assists with SC, ST, OBC, and MOBC Caste Certificate applications notified by the Government of Assam.",
      },
      {
        question: "What if my father does not have a digital Caste Certificate?",
        answer:
          "Depending on local authority rules, ancestral legacy data, school/land records, and a recommendation certificate from a recognized Caste Association or Gaon Pradhan / Ward Commissioner may be required.",
      },
      {
        question: "Is Caste Certificate the same as an OBC Non-Creamy Layer (NCL) certificate?",
        answer:
          "No. For OBC/MOBC Non-Creamy Layer status, an Income Certificate and digital caste record are typically required separately.",
      },
      {
        question: "How much does a Caste Certificate application cost?",
        answer:
          "Official online portal fees are nominal (typically around ₹30–₹40 on Sewa Setu). Contact User Store for pricing regarding store preparation and printing services.",
      },
      {
        question: "How long does approval take?",
        answer:
          "Caste Certificates are generally processed in 7 to 15 working days after verification by the concerned officer.",
      },
      {
        question: "Can I check status or download my certificate later?",
        answer:
          "Yes. Keep your Application Reference Number safe to check progress on Sewa Setu or visit User Store for printout support once approved.",
      },
    ],
    relatedServiceSlugs: [
      "income-certificate",
      "residence-certificate",
      "e-district-services",
    ],
    searchKeywords:
      "caste certificate sc st obc mobc ncl reservation community lineage sewasetu",
    verificationStatus: "verified",
    sourceReferences: [
      "https://sewasetu.assam.gov.in/",
      "User Store live catalogue (Income, Caste, PRC)",
    ],
    lastVerifiedDate: "2026-12-12",
    is_active: true,
  },
  {
    id: 104,
    slug: "e-district-services",
    name: "e-District Services Assistance",
    shortTitle: "e-District Services",
    categoryCode: "csc",
    categoryName: "CSC Government Services",
    subCategory: "portals_schemes",
    subCategoryLabel: "e-District & Welfare Schemes",
    iconKey: "edistrict",
    description:
      "Assisted citizen submissions, acknowledgement tracking, and digitally signed certificate printouts across Assam e-District and Sewa Setu portals.",
    purpose:
      "Helps citizens access multiple Assam G2C digital certificates, revenue records, and status checks smoothly without formatting or upload errors.",
    eligibility: [
      "Open to citizens requiring Assam e-District or Sewa Setu portal certificate and document services.",
      "Applicants must hold valid identity, address, and service-specific supporting documents.",
    ],
    eligibilityNote:
      "Individual certificate rules vary by service and issuing department on Assam e-District / Sewa Setu.",
    requiredDocuments: [
      "Aadhaar Card, Voter ID, or other valid photo identity proof",
      "Current address proof (Electricity Bill, Ration Card, or Voter List)",
      "Passport-size photograph",
      "Service-specific supporting documents or existing Application Reference Number (for tracking/download)",
    ],
    requiredDocumentsSummary:
      "Identity proof, address proof, photo, and service-specific records or application reference number.",
    applicationSteps: [
      "Discuss the required e-District / Sewa Setu service at User Store or via WhatsApp to confirm the exact document checklist.",
      "Bring original documents for clarity check, proper PDF/image sizing, and digital form preparation.",
      "Submit the application through the authorized citizen portal workflow with accurate applicant details.",
      "Receive the printed acknowledgement slip containing your reference number for tracking.",
      "Return for official digitally signed certificate download and laser printout once approved.",
    ],
    charges: {
      governmentFee:
        "Varies by selected e-District / Sewa Setu service (confirmed prior to portal payment).",
      storeAssistanceCharge: STORE_PRICING_FALLBACK,
      notes:
        "Statutory portal fees depend on the specific certificate or record requested.",
    },
    processingTime:
      "Depends on the selected certificate and relevant government department (typically 7 to 30 working days).",
    processingNote:
      "User Store assists with preparation and status lookup; department review times vary by service.",
    officialPortal: {
      label: "Assam e-District Portal",
      url: "https://edistrict.assam.gov.in/",
      authority: "Government of Assam",
    },
    secondaryPortal: {
      label: "Sewa Setu Assam Unified Portal",
      url: "https://sewasetu.assam.gov.in/",
      authority: "Government of Assam (ARTPS)",
    },
    faqs: [
      {
        question: "What services fall under e-District & Sewa Setu assistance?",
        answer:
          "Common citizen services include Income, Caste, and Permanent Residence certificates, next-of-kin or family certificates, application status checks, and approved certificate printing.",
      },
      {
        question: "Can User Store help check an already submitted e-District application?",
        answer:
          "Yes. Bring or share your Application Reference Number and User Store can assist with checking public status updates and downloading approved certificates.",
      },
      {
        question: "What documents do I need for an e-District service?",
        answer:
          "Usually a photo ID, address proof, passport-size photo, and supporting documents specific to the requested certificate are required.",
      },
      {
        question: "What are the charges for e-District assistance?",
        answer:
          "Government portal fees depend on the service chosen. Contact User Store for pricing regarding form filling, scanning, and printout charges.",
      },
      {
        question: "How long do e-District applications take?",
        answer:
          "Most notified services take between 7 and 30 working days depending on local Circle Officer or departmental verification.",
      },
    ],
    relatedServiceSlugs: [
      "income-certificate",
      "residence-certificate",
      "government-scheme-assistance",
    ],
    searchKeywords:
      "edistrict e-district assam citizen portal certificate download status check sewasetu csc",
    verificationStatus: "verified",
    sourceReferences: [
      "https://edistrict.assam.gov.in/",
      "https://sewasetu.assam.gov.in/",
      "User Store live catalogue (#1 e-District & CSC Certificate Assistance)",
    ],
    lastVerifiedDate: "2026-12-12",
    is_active: true,
  },
  {
    id: 105,
    slug: "government-scheme-assistance",
    name: "Government Scheme & Welfare Assistance",
    shortTitle: "Welfare & Scheme Help",
    categoryCode: "csc",
    categoryName: "CSC Government Services",
    subCategory: "portals_schemes",
    subCategoryLabel: "e-District & Welfare Schemes",
    iconKey: "welfare",
    description:
      "Guided eligibility checks, e-KYC preparation, and portal form support for Ration Card (NFSA) and Ayushman Bharat (PM-JAY) welfare applications.",
    purpose:
      "Helps families verify beneficiary status, complete e-KYC documentation, and submit clean applications for essential government healthcare and food security schemes.",
    eligibility: [
      "Eligibility is determined strictly by central and state scheme norms (such as SECC / NFSA beneficiary criteria).",
      "Applicants generally require an active Aadhaar-linked mobile number for beneficiary verification or e-KYC.",
    ],
    eligibilityNote:
      "Scheme inclusion, Ration Card approvals, and PM-JAY coverage are governed solely by official NHA and Assam Food & Civil Supplies authorities.",
    requiredDocuments: [
      "Aadhaar Card of applicant and family members",
      "Existing Ration Card or NFSA family ID (for Ration Card updates or Ayushman card verification)",
      "Active mobile number linked with Aadhaar for OTP verification (completed in person)",
      "Bank passbook and passport-size photograph where required by the scheme",
    ],
    requiredDocumentsSummary:
      "Family Aadhaar cards, Ration Card / NFSA ID, Aadhaar-linked mobile number, and scheme-specific records.",
    applicationSteps: [
      "Visit User Store or message on WhatsApp with the scheme name (such as Ayushman Bharat or Ration Card update).",
      "Check official beneficiary eligibility and gather family Aadhaar and Ration Card details.",
      "Complete guided form preparation or e-KYC verification at User Store using your own OTP/biometric presence.",
      "Review confirmation details carefully and keep a printed copy of the acknowledgement or health card.",
      "Follow up through official scheme portals or User Store if departmental verification is pending.",
    ],
    charges: {
      governmentFee:
        "Varies by welfare scheme; many beneficiary checks and Ayushman PM-JAY downloads carry ₹0 statutory portal fee.",
      storeAssistanceCharge: STORE_PRICING_FALLBACK,
      notes:
        "User Store never guarantees welfare enrolment; confirm applicable service charges in-store before processing.",
    },
    processingTime:
      "Beneficiary checks and approved card downloads are often immediate; new scheme enrolments or Ration Card updates depend on government authority review.",
    processingNote:
      "Never share personal OTPs, passwords, or PINs via chat messages; OTP verification must be done in person.",
    officialPortal: {
      label: "Ayushman Bharat PM-JAY Portal",
      url: "https://beneficiary.nha.gov.in/",
      authority: "National Health Authority (NHA)",
    },
    secondaryPortal: {
      label: "Assam Food & Civil Supplies (NFSA)",
      url: "https://fcsca.assam.gov.in/",
      authority: "Government of Assam",
    },
    faqs: [
      {
        question: "Which government welfare schemes are supported here?",
        answer:
          "User Store highlights support for Ration Card (NFSA) applications/updates and Ayushman Bharat (PM-JAY) beneficiary lookup, e-KYC guidance, and card printing.",
      },
      {
        question: "Can User Store check if my family is eligible for Ayushman Bharat?",
        answer:
          "Yes. Visit User Store with your Aadhaar and Ration Card details to look up your beneficiary eligibility on the official NHA portal.",
      },
      {
        question: "Do I need to share my Aadhaar OTP over WhatsApp?",
        answer:
          "No. Never share OTPs, banking passwords, or PINs over chat. Any OTP or biometric verification is performed only in person during your visit.",
      },
      {
        question: "Are there any government fees for Ration Card or Ayushman card checks?",
        answer:
          "Many official beneficiary checks and card downloads carry zero portal fee, while specific updates vary by department. Contact User Store for pricing regarding store assistance and PVC/colour printing.",
      },
      {
        question: "How long do Ration Card or welfare applications take?",
        answer:
          "Card downloads for already approved beneficiaries are immediate, whereas new inclusions or Ration Card modifications depend entirely on departmental verification timelines.",
      },
    ],
    relatedServiceSlugs: [
      "e-district-services",
      "income-certificate",
      "residence-certificate",
    ],
    searchKeywords:
      "government scheme welfare ration card nfsa ayushman bharat pmjay health card ekyc csc",
    verificationStatus: "partial",
    sourceReferences: [
      "https://beneficiary.nha.gov.in/",
      "https://fcsca.assam.gov.in/",
      "https://nfsa.gov.in/",
      "User Store promotional desk (Ration Card & Ayushman Bharat)",
    ],
    lastVerifiedDate: "2026-12-12",
    is_active: true,
  },
];

// Proposed CSC catalogue entries identified during audit (kept unpublished pending explicit User Store confirmation).
export const proposedCscCatalogEntries: CscServiceDetail[] = [
  {
    id: 901,
    slug: "birth-certificate-assistance",
    name: "Birth Certificate Assistance",
    shortTitle: "Birth Certificate",
    categoryCode: "csc",
    categoryName: "CSC Government Services",
    subCategory: "certificates",
    subCategoryLabel: "Certificates",
    iconKey: "birth",
    description:
      "Proposed CSC assistance entry for Civil Registration System (CRS) / Sewa Setu birth registration and delayed birth certificate documentation.",
    purpose:
      "Assists parents and guardians with organizing hospital discharge slips and civil registration records for birth registration.",
    eligibility: [
      "Parents or legal guardians of children born in institutional hospitals or at home within Assam.",
      "Delayed registrations beyond 21 days / 1 year require statutory authority or magistrate clearance.",
    ],
    eligibilityNote:
      "Proposed catalogue entry — pending User Store confirmation before public publication.",
    requiredDocuments: [
      "Hospital birth report or discharge summary",
      "Parents' identity proofs (Aadhaar / Voter ID)",
      "Marriage certificate or local authority declaration (for non-institutional births)",
    ],
    requiredDocumentsSummary:
      "Hospital birth report/discharge slip, parents' identity proofs, and declaration if applicable.",
    applicationSteps: [
      "Verify whether birth was registered at the hospital or requires local registrar / delayed filing.",
      "Organize medical discharge slips and parents' ID documents.",
      "Submit via official Civil Registration System (CRS) or Sewa Setu workflow.",
    ],
    charges: {
      governmentFee:
        "Free within 21 days of birth; statutory late fees apply for delayed reporting under CRS rules.",
      storeAssistanceCharge: STORE_PRICING_FALLBACK,
    },
    processingTime:
      "Typically 3 to 7 working days (within 21 days) or 15–30 days for delayed verification.",
    processingNote: "Subject to local Registrar / Magistrate verification.",
    officialPortal: {
      label: "Civil Registration System (CRS) India",
      url: "https://crsorgi.gov.in/",
      authority: "Office of the Registrar General, India",
    },
    faqs: [],
    relatedServiceSlugs: ["income-certificate", "residence-certificate"],
    searchKeywords: "birth certificate crs registration hospital delayed",
    verificationStatus: "pending_client_confirmation",
    sourceReferences: ["https://crsorgi.gov.in/", "https://sewasetu.assam.gov.in/"],
    lastVerifiedDate: "2026-12-12",
    is_active: false,
  },
  {
    id: 902,
    slug: "death-certificate-assistance",
    name: "Death Certificate Assistance",
    shortTitle: "Death Certificate",
    categoryCode: "csc",
    categoryName: "CSC Government Services",
    subCategory: "certificates",
    subCategoryLabel: "Certificates",
    iconKey: "death",
    description:
      "Proposed CSC assistance entry for CRS / Sewa Setu death certificate registration and document checklist preparation.",
    purpose:
      "Supports close relatives in preparing hospital cause-of-death or local authority records for official death registration.",
    eligibility: [
      "Close family members or legal informants reporting an occurrence within the local registrar jurisdiction.",
    ],
    eligibilityNote:
      "Proposed catalogue entry — pending User Store confirmation before public publication.",
    requiredDocuments: [
      "Medical Certificate of Cause of Death (Form 4 / 4A) for institutional deaths",
      "Cremation/burial ground receipt or relative declaration for non-institutional deaths",
      "Identity proof of the deceased and informant",
    ],
    requiredDocumentsSummary:
      "Medical Form 4/4A or cremation proof, deceased ID, and informant ID.",
    applicationSteps: [
      "Review hospital Form 4/4A or local cremation certificate.",
      "Complete CRS / Sewa Setu reporting within statutory window.",
    ],
    charges: {
      governmentFee:
        "Free within 21 days of occurrence; statutory late fees apply for delayed reporting.",
      storeAssistanceCharge: STORE_PRICING_FALLBACK,
    },
    processingTime: "Typically 3 to 7 working days for timely reporting.",
    processingNote: "Subject to local Registrar verification.",
    officialPortal: {
      label: "Civil Registration System (CRS) India",
      url: "https://crsorgi.gov.in/",
      authority: "Office of the Registrar General, India",
    },
    faqs: [],
    relatedServiceSlugs: ["e-district-services"],
    searchKeywords: "death certificate crs form 4 registration",
    verificationStatus: "pending_client_confirmation",
    sourceReferences: ["https://crsorgi.gov.in/", "https://sewasetu.assam.gov.in/"],
    lastVerifiedDate: "2026-12-12",
    is_active: false,
  },
  {
    id: 903,
    slug: "employment-exchange-registration",
    name: "Employment Exchange Registration Assistance",
    shortTitle: "Employment Exchange",
    categoryCode: "csc",
    categoryName: "CSC Government Services",
    subCategory: "portals_schemes",
    subCategoryLabel: "e-District & Welfare Schemes",
    iconKey: "employment",
    description:
      "Proposed CSC assistance entry for Assam Employment Exchange registration and renewal through Sewa Setu.",
    purpose:
      "Helps job seekers prepare academic certificates and Assam residency records for the 16-digit Employment Exchange registration card.",
    eligibility: [
      "Residents of Assam aged 14 years or above seeking Employment Exchange registration or renewal.",
    ],
    eligibilityNote:
      "Proposed catalogue entry — pending User Store confirmation before public publication.",
    requiredDocuments: [
      "Age proof (Birth Certificate, HSLC Admit Card, or School Certificate)",
      "Assam residency proof (Aadhaar with Assam address, EPIC, or land/parent documents)",
      "All academic pass certificates and mark sheets",
    ],
    requiredDocumentsSummary:
      "Age proof, Assam address Aadhaar/EPIC, and educational mark sheets.",
    applicationSteps: [
      "Verify age, address, and chronological qualification certificates.",
      "Submit registration on Sewa Setu Assam and download the 16-digit card.",
    ],
    charges: {
      governmentFee: "₹0 government fee when applying online via Sewa Setu Assam.",
      storeAssistanceCharge: STORE_PRICING_FALLBACK,
    },
    processingTime: "Issued online upon verification (valid for 3 years).",
    processingNote: "Subject to Directorate of Employment & Craftsmen Training, Assam.",
    officialPortal: {
      label: "Sewa Setu Assam Portal",
      url: "https://sewasetu.assam.gov.in/",
      authority: "Directorate of Employment & Craftsmen Training, Assam",
    },
    faqs: [],
    relatedServiceSlugs: ["residence-certificate", "e-district-services"],
    searchKeywords: "employment exchange card assam adre job registration renewal",
    verificationStatus: "pending_client_confirmation",
    sourceReferences: [
      "https://sewasetu.assam.gov.in/",
      "https://employment.assam.gov.in/",
    ],
    lastVerifiedDate: "2026-12-12",
    is_active: false,
  },
  {
    id: 904,
    slug: "government-application-form-assistance",
    name: "Government Application Form Assistance",
    shortTitle: "Government Form Help",
    categoryCode: "csc",
    categoryName: "CSC Government Services",
    subCategory: "portals_schemes",
    subCategoryLabel: "e-District & Welfare Schemes",
    iconKey: "forms",
    description:
      "Proposed CSC assistance entry for online recruitment, scholarship, and public examination application form submission.",
    purpose:
      "Provides accurate photo/signature resizing, document PDF formatting, and guided online form entry.",
    eligibility: [
      "Applicants meeting the eligibility criteria of the respective official notification.",
    ],
    eligibilityNote:
      "Proposed catalogue entry — pending User Store confirmation before public publication.",
    requiredDocuments: [
      "Official notification / advertisement reference",
      "Passport photo, signature, identity proof, and educational/category certificates",
    ],
    requiredDocumentsSummary:
      "Photo, signature, ID proof, and relevant academic/category certificates.",
    applicationSteps: [
      "Verify official notification deadlines and eligibility.",
      "Scan and format photo/signature to portal specifications.",
      "Review filled form before submission and print confirmation receipt.",
    ],
    charges: {
      governmentFee: "Varies strictly by the official exam or scholarship notification.",
      storeAssistanceCharge: STORE_PRICING_FALLBACK,
    },
    processingTime: "Acknowledgement generated immediately upon portal submission.",
    processingNote: "Subject to respective examination or welfare board rules.",
    officialPortal: {
      label: "Sewa Setu Assam Portal",
      url: "https://sewasetu.assam.gov.in/",
      authority: "Respective Government Portal / Board",
    },
    faqs: [],
    relatedServiceSlugs: ["e-district-services", "income-certificate"],
    searchKeywords: "government form application scholarship recruitment admit card",
    verificationStatus: "pending_client_confirmation",
    sourceReferences: ["https://sewasetu.assam.gov.in/"],
    lastVerifiedDate: "2026-12-12",
    is_active: false,
  },
];

export function getActiveCscServices(): CscServiceDetail[] {
  return cscServicesList.filter((service) => service.is_active);
}

export function getCscServiceBySlug(slug: string): CscServiceDetail | undefined {
  const clean = slug.trim().toLowerCase();
  if (!clean) return undefined;
  return getActiveCscServices().find(
    (service) => service.slug.toLowerCase() === clean,
  );
}

export function getRelatedCscServices(
  service: CscServiceDetail,
  limit = 3,
): CscServiceDetail[] {
  const active = getActiveCscServices();
  const bySlug = new Map(active.map((item) => [item.slug, item]));
  const picked: CscServiceDetail[] = [];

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

export function filterCscServices(
  subCategory: string,
  searchQuery: string,
): CscServiceDetail[] {
  const cleanType = subCategory.trim().toLowerCase();
  const cleanQ = searchQuery.trim().replace(/\s+/g, " ").toLowerCase();

  return getActiveCscServices().filter((service) => {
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
}
