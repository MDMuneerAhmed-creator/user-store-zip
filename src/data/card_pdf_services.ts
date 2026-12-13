import {
  STORE_PRICING_FALLBACK,
  ServiceFaqItem,
  ServiceVerificationStatus,
} from "./csc_services.js";

export type CardPdfSubCategoryCode =
  | "identity_downloads"
  | "transport_downloads"
  | "certificate_downloads"
  | "pdf_digital_services";

export interface CardPdfServiceDetail {
  id: number;
  slug: string;
  name: string;
  shortTitle: string;
  categoryCode: "cards";
  categoryName: string;
  subCategory: CardPdfSubCategoryCode;
  subCategoryLabel: string;
  iconKey:
    | "download"
    | "card"
    | "certificate"
    | "pdf"
    | "print"
    | "compress"
    | "merge"
    | "id_generic";
  description: string;
  purpose: string;
  isExistingReference: boolean;
  canonicalRoute?: string;
  officialAuthority: string;
  officialPortalRef?: { label: string; url: string; authority: string };
  charges: { governmentFee: string; storeAssistanceCharge: string };
  processingTime: string;
  processingNote: string;
  faqs: ServiceFaqItem[];
  relatedServiceSlugs: string[];
  searchKeywords: string;
  verificationStatus: ServiceVerificationStatus;
  sourceReferences: string[];
  lastVerifiedDate: string;
  is_active: boolean;
}

export interface CardPdfSubCategoryOption {
  code: "" | CardPdfSubCategoryCode;
  label: string;
}

export const CARD_PDF_SUB_CATEGORIES: CardPdfSubCategoryOption[] = [
  { code: "", label: "All Card & PDF Services" },
  { code: "identity_downloads", label: "Identity Card Downloads" },
  { code: "transport_downloads", label: "Transport Documents" },
  { code: "certificate_downloads", label: "Government Certificates" },
  { code: "pdf_digital_services", label: "PDF & Digital Services" },
];

export const cardPdfServicesList: CardPdfServiceDetail[] = [
  // 1. Identity Card Download Assistance (Reused & New)
  {
    id: 501,
    slug: "pan-card-pdf-download",
    name: "PAN Card PDF Download",
    shortTitle: "PAN PDF Download",
    categoryCode: "cards",
    categoryName: "Online Card & PDF Centre",
    subCategory: "identity_downloads",
    subCategoryLabel: "Identity Card Downloads",
    iconKey: "card",
    description: "Assisted digital e-PAN PDF retrieval and printing via Income Tax Department / Protean / UTIITSL portals.",
    purpose: "Retrieves official digital signed e-PAN PDF documents for financial submissions.",
    isExistingReference: true,
    canonicalRoute: "/services/id-cards/new-pan-card/",
    officialAuthority: "Income Tax Department of India",
    officialPortalRef: { label: "Income Tax Department Portal", url: "https://www.incometax.gov.in/", authority: "Income Tax Department" },
    charges: { governmentFee: "₹0 official download fee (nominal portal reprint fee if applicable).", storeAssistanceCharge: STORE_PRICING_FALLBACK },
    processingTime: "Immediate retrieval assistance.",
    processingNote: "Requires registered mobile number OTP authentication.",
    faqs: [
      { question: "Is e-PAN legally valid?", answer: "Yes, digitally signed e-PAN is accepted for financial and tax verification." },
    ],
    relatedServiceSlugs: ["aadhaar-card-pdf-download", "voter-id-pdf-download"],
    searchKeywords: "pan card pdf download e-pan income tax nsdl utiitsl",
    verificationStatus: "verified",
    sourceReferences: ["https://www.incometax.gov.in/"],
    lastVerifiedDate: "2026-12-12",
    is_active: true,
  },
  {
    id: 502,
    slug: "aadhaar-card-pdf-download",
    name: "Aadhaar Card PDF Download",
    shortTitle: "Aadhaar PDF Download",
    categoryCode: "cards",
    categoryName: "Online Card & PDF Centre",
    subCategory: "identity_downloads",
    subCategoryLabel: "Identity Card Downloads",
    iconKey: "card",
    description: "Assisted official UIDAI e-Aadhaar PDF download, password unlocking, and high-quality printout.",
    purpose: "Downloads secure password-protected e-Aadhaar PDF documents from UIDAI.",
    isExistingReference: true,
    canonicalRoute: "/services/id-cards/aadhaar-download-print/",
    officialAuthority: "Unique Identification Authority of India (UIDAI)",
    officialPortalRef: { label: "UIDAI Portal", url: "https://uidai.gov.in/", authority: "UIDAI" },
    charges: { governmentFee: "₹0 official UIDAI download fee.", storeAssistanceCharge: STORE_PRICING_FALLBACK },
    processingTime: "Immediate download assistance.",
    processingNote: "Requires UIDAI registered mobile number OTP.",
    faqs: [
      { question: "What is the e-Aadhaar PDF password?", answer: "First 4 letters of your name in uppercase + birth year (YYYY)." },
    ],
    relatedServiceSlugs: ["pan-card-pdf-download", "ayushman-card-download"],
    searchKeywords: "aadhaar download pdf uidai myaadhaar e-aadhaar print",
    verificationStatus: "verified",
    sourceReferences: ["https://uidai.gov.in/"],
    lastVerifiedDate: "2026-12-12",
    is_active: true,
  },
  {
    id: 503,
    slug: "voter-id-pdf-download",
    name: "Voter ID and e-EPIC Download",
    shortTitle: "e-EPIC Download",
    categoryCode: "cards",
    categoryName: "Online Card & PDF Centre",
    subCategory: "identity_downloads",
    subCategoryLabel: "Identity Card Downloads",
    iconKey: "card",
    description: "Assisted secure digital Voter ID (e-EPIC) PDF download on the Voter Service Portal.",
    purpose: "Retrieves official digital Voter ID PDF with secure QR code verification.",
    isExistingReference: true,
    canonicalRoute: "/services/id-cards/e-epic-download/",
    officialAuthority: "Election Commission of India",
    officialPortalRef: { label: "Voter Service Portal", url: "https://voters.eci.gov.in/", authority: "ECI" },
    charges: { governmentFee: "₹0 official portal download fee.", storeAssistanceCharge: STORE_PRICING_FALLBACK },
    processingTime: "Immediate download.",
    processingNote: "Requires EPIC number and mobile OTP verification.",
    faqs: [
      { question: "Is e-EPIC valid for voting?", answer: "Yes, e-EPIC is legally valid for identification and voting." },
    ],
    relatedServiceSlugs: ["pan-card-pdf-download", "aadhaar-card-pdf-download"],
    searchKeywords: "voter id e-epic download digital pdf eci voters portal",
    verificationStatus: "verified",
    sourceReferences: ["https://voters.eci.gov.in/"],
    lastVerifiedDate: "2026-12-12",
    is_active: true,
  },
  {
    id: 504,
    slug: "ayushman-card-download",
    name: "Ayushman Card Download",
    shortTitle: "Ayushman Card Download",
    categoryCode: "cards",
    categoryName: "Online Card & PDF Centre",
    subCategory: "identity_downloads",
    subCategoryLabel: "Identity Card Downloads",
    iconKey: "download",
    description: "Assisted digital Ayushman Bharat health card (PM-JAY) PDF download and PVC card printout assistance.",
    purpose: "Retrieves official AB-PMJAY digital health cards for cashless hospitalisation benefits.",
    isExistingReference: false,
    canonicalRoute: "/services/card-pdf/ayushman-card-download/",
    officialAuthority: "National Health Authority (NHA)",
    officialPortalRef: { label: "Beneficiary Ayushman Portal", url: "https://beneficiary.nha.gov.in/", authority: "National Health Authority" },
    charges: { governmentFee: "₹0 official download fee.", storeAssistanceCharge: STORE_PRICING_FALLBACK },
    processingTime: "Immediate lookup and download assistance.",
    processingNote: "Requires Aadhaar or mobile OTP authentication on NHA portal.",
    faqs: [
      { question: "What is required to download an Ayushman card?", answer: "Eligible beneficiaries need their Aadhaar number or registered mobile number for OTP authentication." },
    ],
    relatedServiceSlugs: ["ration-card-download", "aadhaar-card-pdf-download"],
    searchKeywords: "ayushman bharat card download pmjay health authority",
    verificationStatus: "verified",
    sourceReferences: ["https://beneficiary.nha.gov.in/"],
    lastVerifiedDate: "2026-12-12",
    is_active: true,
  },
  {
    id: 505,
    slug: "ration-card-download",
    name: "Ration Card Download",
    shortTitle: "Ration Card Download",
    categoryCode: "cards",
    categoryName: "Online Card & PDF Centre",
    subCategory: "identity_downloads",
    subCategoryLabel: "Identity Card Downloads",
    iconKey: "download",
    description: "Assisted digital Ration Card PDF download and printing via Assam Food & Civil Supplies portal (NFSA).",
    purpose: "Retrieves official digital ration card documents for subsidized food grains and ID verification.",
    isExistingReference: false,
    canonicalRoute: "/services/card-pdf/ration-card-download/",
    officialAuthority: "Department of Food, Civil Supplies & Consumer Affairs, Assam",
    officialPortalRef: { label: "Assam Food & Civil Supplies Portal", url: "https://fcsca.assam.gov.in/", authority: "Government of Assam" },
    charges: { governmentFee: "₹0 official portal download fee.", storeAssistanceCharge: STORE_PRICING_FALLBACK },
    processingTime: "Immediate lookup assistance.",
    processingNote: "Requires NFSA ration card number or district beneficiary details.",
    faqs: [
      { question: "Can I download my Assam ration card online?", answer: "Yes, registered beneficiaries can access digital ration cards via state food and NFSA portals." },
    ],
    relatedServiceSlugs: ["income-certificate-download", "ayushman-card-download"],
    searchKeywords: "ration card download nfsa assam food civil supplies fcsca pdf",
    verificationStatus: "verified",
    sourceReferences: ["https://fcsca.assam.gov.in/", "https://nfsa.gov.in/"],
    lastVerifiedDate: "2026-12-13",
    is_active: true,
  },

  // 2. Transport Document Assistance (Reused)
  {
    id: 506,
    slug: "driving-licence-download",
    name: "Driving Licence Download",
    shortTitle: "DL Download",
    categoryCode: "cards",
    categoryName: "Online Card & PDF Centre",
    subCategory: "transport_downloads",
    subCategoryLabel: "Transport Documents",
    iconKey: "card",
    description: "Assisted digital Driving Licence (DL) PDF retrieval and verification on Sarathi Parivahan portal.",
    purpose: "Downloads digital driving licence records and DigiLocker verified copies.",
    isExistingReference: true,
    canonicalRoute: "/services/rto/new-driving-licence/",
    officialAuthority: "Ministry of Road Transport & Highways (MoRTH)",
    officialPortalRef: { label: "Sarathi Parivahan Portal", url: "https://sarathi.parivahan.gov.in/", authority: "MoRTH" },
    charges: { governmentFee: "₹0 official portal download fee.", storeAssistanceCharge: STORE_PRICING_FALLBACK },
    processingTime: "Immediate retrieval assistance.",
    processingNote: "Requires DL number and date of birth.",
    faqs: [
      { question: "Is digital DL valid?", answer: "Yes, digital DL on DigiLocker or mParivahan is legally valid under Motor Vehicles Act." },
    ],
    relatedServiceSlugs: ["rc-download", "pan-card-pdf-download"],
    searchKeywords: "driving licence download dl sarathi parivahan mparivahan",
    verificationStatus: "verified",
    sourceReferences: ["https://sarathi.parivahan.gov.in/"],
    lastVerifiedDate: "2026-12-12",
    is_active: true,
  },
  {
    id: 507,
    slug: "rc-download",
    name: "Vehicle Registration Certificate (RC) Download",
    shortTitle: "RC Download",
    categoryCode: "cards",
    categoryName: "Online Card & PDF Centre",
    subCategory: "transport_downloads",
    subCategoryLabel: "Transport Documents",
    iconKey: "card",
    description: "Assisted digital Vehicle Registration Certificate (RC) verification and PDF download on Vahan Parivahan.",
    purpose: "Retrieves vehicle registration particulars and digital RC status.",
    isExistingReference: true,
    canonicalRoute: "/services/rto/duplicate-rc/",
    officialAuthority: "Ministry of Road Transport & Highways (MoRTH)",
    officialPortalRef: { label: "Vahan Parivahan Portal", url: "https://vahan.parivahan.gov.in/", authority: "MoRTH" },
    charges: { governmentFee: "₹0 official portal fee.", storeAssistanceCharge: STORE_PRICING_FALLBACK },
    processingTime: "Immediate lookup assistance.",
    processingNote: "Requires vehicle registration number and chassis number digits.",
    faqs: [
      { question: "What is needed to check RC status online?", answer: "Vehicle registration number (e.g. AS01...) and last 5 digits of chassis number." },
    ],
    relatedServiceSlugs: ["driving-licence-download", "pan-card-pdf-download", "aadhaar-card-pdf-download"],
    searchKeywords: "vehicle registration certificate rc download vahan parivahan",
    verificationStatus: "verified",
    sourceReferences: ["https://vahan.parivahan.gov.in/"],
    lastVerifiedDate: "2026-12-12",
    is_active: true,
  },

  // 3. Government Certificate Assistance (Reused & New)
  {
    id: 508,
    slug: "income-certificate-download",
    name: "Income Certificate Download",
    shortTitle: "Income Certificate",
    categoryCode: "cards",
    categoryName: "Online Card & PDF Centre",
    subCategory: "certificate_downloads",
    subCategoryLabel: "Government Certificates",
    iconKey: "certificate",
    description: "Assisted digital download of approved Income Certificates from Assam Sewa Setu / e-District portal.",
    purpose: "Retrieves digitally signed official income certificates for scholarships and welfare schemes.",
    isExistingReference: true,
    canonicalRoute: "/services/csc/income-certificate/",
    officialAuthority: "Government of Assam",
    officialPortalRef: { label: "Assam Sewa Setu Portal", url: "https://sewasetu.assam.gov.in/", authority: "Government of Assam" },
    charges: { governmentFee: "₹0 official portal download fee.", storeAssistanceCharge: STORE_PRICING_FALLBACK },
    processingTime: "Immediate upon application approval.",
    processingNote: "Requires Sewa Setu application reference number.",
    faqs: [
      { question: "How do I download my income certificate?", answer: "Provide your Sewa Setu application reference number for assisted download." },
    ],
    relatedServiceSlugs: ["caste-certificate-download", "residence-certificate-download"],
    searchKeywords: "income certificate download sewasetu assam edistrict pdf",
    verificationStatus: "verified",
    sourceReferences: ["https://sewasetu.assam.gov.in/"],
    lastVerifiedDate: "2026-12-12",
    is_active: true,
  },
  {
    id: 509,
    slug: "caste-certificate-download",
    name: "Caste Certificate Download",
    shortTitle: "Caste Certificate",
    categoryCode: "cards",
    categoryName: "Online Card & PDF Centre",
    subCategory: "certificate_downloads",
    subCategoryLabel: "Government Certificates",
    iconKey: "certificate",
    description: "Assisted digital download of approved Caste Certificates (SC/ST/OBC/MOBC) from Assam Sewa Setu.",
    purpose: "Retrieves official digital caste certificates for reservations and educational admissions.",
    isExistingReference: true,
    canonicalRoute: "/services/csc/caste-certificate/",
    officialAuthority: "Government of Assam",
    officialPortalRef: { label: "Assam Sewa Setu Portal", url: "https://sewasetu.assam.gov.in/", authority: "Government of Assam" },
    charges: { governmentFee: "₹0 official portal download fee.", storeAssistanceCharge: STORE_PRICING_FALLBACK },
    processingTime: "Immediate upon approval.",
    processingNote: "Requires application reference ID.",
    faqs: [
      { question: "Is online caste certificate legally valid?",
        answer: "Yes, digitally signed certificates downloaded from Sewa Setu carry official QR verification." },
    ],
    relatedServiceSlugs: ["income-certificate-download", "residence-certificate-download"],
    searchKeywords: "caste certificate download sc st obc mobc sewasetu assam",
    verificationStatus: "verified",
    sourceReferences: ["https://sewasetu.assam.gov.in/"],
    lastVerifiedDate: "2026-12-12",
    is_active: true,
  },
  {
    id: 510,
    slug: "residence-certificate-download",
    name: "Residence Certificate Download",
    shortTitle: "Residence Certificate",
    categoryCode: "cards",
    categoryName: "Online Card & PDF Centre",
    subCategory: "certificate_downloads",
    subCategoryLabel: "Government Certificates",
    iconKey: "certificate",
    description: "Assisted digital download of approved Permanent Residence Certificates (PRC) from Assam Sewa Setu.",
    purpose: "Retrieves official residence and domicile certificates.",
    isExistingReference: true,
    canonicalRoute: "/services/csc/residence-certificate/",
    officialAuthority: "Government of Assam",
    officialPortalRef: { label: "Assam Sewa Setu Portal", url: "https://sewasetu.assam.gov.in/", authority: "Government of Assam" },
    charges: { governmentFee: "₹0 official portal download fee.", storeAssistanceCharge: STORE_PRICING_FALLBACK },
    processingTime: "Immediate upon approval.",
    processingNote: "Requires reference ID.",
    faqs: [
      { question: "Can I print my residence certificate at User Store?", answer: "Yes, we provide assisted download and high-quality colour/laminated printing." },
    ],
    relatedServiceSlugs: ["income-certificate-download", "caste-certificate-download"],
    searchKeywords: "residence certificate prc download sewasetu assam domicile",
    verificationStatus: "verified",
    sourceReferences: ["https://sewasetu.assam.gov.in/"],
    lastVerifiedDate: "2026-12-12",
    is_active: true,
  },
  {
    id: 511,
    slug: "birth-certificate-download",
    name: "Birth Certificate Download",
    shortTitle: "Birth Certificate",
    categoryCode: "cards",
    categoryName: "Online Card & PDF Centre",
    subCategory: "certificate_downloads",
    subCategoryLabel: "Government Certificates",
    iconKey: "certificate",
    description: "Assisted digital birth certificate retrieval and download via Civil Registration System (CRS) portal.",
    purpose: "Retrieves official government birth registration certificates.",
    isExistingReference: false,
    canonicalRoute: "/services/card-pdf/birth-certificate-download/",
    officialAuthority: "Office of the Registrar General & Census Commissioner of India / CRS",
    officialPortalRef: { label: "Civil Registration System Portal", url: "https://crsorgi.gov.in/", authority: "Government of India" },
    charges: { governmentFee: "₹0 official portal download fee.", storeAssistanceCharge: STORE_PRICING_FALLBACK },
    processingTime: "Immediate lookup assistance.",
    processingNote: "Requires registration number or birth event reference details.",
    faqs: [
      { question: "What is needed to download a birth certificate?", answer: "Registration number, date of birth, and district details." },
    ],
    relatedServiceSlugs: ["death-certificate-download", "income-certificate-download"],
    searchKeywords: "birth certificate download crsorgi registrar general pdf",
    verificationStatus: "verified",
    sourceReferences: ["https://crsorgi.gov.in/"],
    lastVerifiedDate: "2026-12-12",
    is_active: true,
  },
  {
    id: 512,
    slug: "death-certificate-download",
    name: "Death Certificate Download",
    shortTitle: "Death Certificate",
    categoryCode: "cards",
    categoryName: "Online Card & PDF Centre",
    subCategory: "certificate_downloads",
    subCategoryLabel: "Government Certificates",
    iconKey: "certificate",
    description: "Assisted digital death certificate retrieval and download via Civil Registration System (CRS) portal.",
    purpose: "Retrieves official government death registration certificates.",
    isExistingReference: false,
    canonicalRoute: "/services/card-pdf/death-certificate-download/",
    officialAuthority: "Office of the Registrar General & Census Commissioner of India / CRS",
    officialPortalRef: { label: "Civil Registration System Portal", url: "https://crsorgi.gov.in/", authority: "Government of India" },
    charges: { governmentFee: "₹0 official portal download fee.", storeAssistanceCharge: STORE_PRICING_FALLBACK },
    processingTime: "Immediate lookup assistance.",
    processingNote: "Requires registration number and event date.",
    faqs: [
      { question: "How can I obtain a death certificate copy?", answer: "Provide registration details for assisted download and certified printout." },
    ],
    relatedServiceSlugs: ["birth-certificate-download", "income-certificate-download"],
    searchKeywords: "death certificate download crsorgi registrar general pdf",
    verificationStatus: "verified",
    sourceReferences: ["https://crsorgi.gov.in/"],
    lastVerifiedDate: "2026-12-12",
    is_active: true,
  },

  // 4. PDF & Digital Document Services (New & Reused)
  {
    id: 513,
    slug: "pdf-conversion",
    name: "PDF Conversion",
    shortTitle: "PDF Conversion",
    categoryCode: "cards",
    categoryName: "Online Card & PDF Centre",
    subCategory: "pdf_digital_services",
    subCategoryLabel: "PDF & Digital Services",
    iconKey: "pdf",
    description: "Assisted conversion of Word, Excel, PowerPoint, or image files into clean, readable PDF documents.",
    purpose: "Converts office documents into standard PDF format required for online portal uploads.",
    isExistingReference: false,
    canonicalRoute: "/services/card-pdf/pdf-conversion/",
    officialAuthority: "User Store Digital Services",
    charges: { governmentFee: "Not applicable.", storeAssistanceCharge: "₹20.00 per conversion request." },
    processingTime: "5 to 10 minutes.",
    processingNote: "Files formatted and converted securely.",
    faqs: [
      { question: "What formats can be converted to PDF?", answer: "DOCX, XLSX, PPTX, JPG, and PNG files." },
    ],
    relatedServiceSlugs: ["pdf-merging", "pdf-compression", "image-to-pdf"],
    searchKeywords: "pdf conversion convert word docx excel to pdf format",
    verificationStatus: "verified",
    sourceReferences: ["User Store Service Catalog"],
    lastVerifiedDate: "2026-12-12",
    is_active: true,
  },
  {
    id: 514,
    slug: "pdf-merging",
    name: "PDF Merging",
    shortTitle: "PDF Merging",
    categoryCode: "cards",
    categoryName: "Online Card & PDF Centre",
    subCategory: "pdf_digital_services",
    subCategoryLabel: "PDF & Digital Services",
    iconKey: "merge",
    description: "Assisted merging of multiple PDF documents or scanned files into a single unified PDF file.",
    purpose: "Combines multiple application forms, certificates, and ID attachments into one structured PDF file.",
    isExistingReference: false,
    canonicalRoute: "/services/card-pdf/pdf-merging/",
    officialAuthority: "User Store Digital Services",
    charges: { governmentFee: "Not applicable.", storeAssistanceCharge: "₹20.00 per merged document." },
    processingTime: "5 to 10 minutes.",
    processingNote: "Ordered and organized page sequences.",
    faqs: [
      { question: "How many PDF files can be combined?", answer: "Multiple PDF files can be merged into a single orderly document." },
    ],
    relatedServiceSlugs: ["pdf-conversion", "pdf-compression", "pdf-splitting"],
    searchKeywords: "pdf merging combine pdf files join documents",
    verificationStatus: "verified",
    sourceReferences: ["User Store Service Catalog"],
    lastVerifiedDate: "2026-12-12",
    is_active: true,
  },
  {
    id: 515,
    slug: "pdf-compression",
    name: "PDF Compression",
    shortTitle: "PDF Compression",
    categoryCode: "cards",
    categoryName: "Online Card & PDF Centre",
    subCategory: "pdf_digital_services",
    subCategoryLabel: "PDF & Digital Services",
    iconKey: "compress",
    description: "Assisted PDF file size reduction to meet portal upload limits (e.g. under 1MB or 500KB).",
    purpose: "Compresses oversized PDF documents so they comply with strict government portal size limits.",
    isExistingReference: false,
    canonicalRoute: "/services/card-pdf/pdf-compression/",
    officialAuthority: "User Store Digital Services",
    charges: { governmentFee: "Not applicable.", storeAssistanceCharge: "₹20.00 per compression request." },
    processingTime: "5 to 10 minutes.",
    processingNote: "Optimizes file size while maintaining text legibility.",
    faqs: [
      { question: "Can you reduce my PDF file to under 500KB?", answer: "Yes, we optimize PDF files to meet portal upload constraints." },
    ],
    relatedServiceSlugs: ["pdf-conversion", "pdf-merging"],
    searchKeywords: "pdf compression reduce file size shrink pdf upload limit",
    verificationStatus: "verified",
    sourceReferences: ["User Store Service Catalog"],
    lastVerifiedDate: "2026-12-12",
    is_active: true,
  },
  {
    id: 516,
    slug: "pdf-splitting",
    name: "PDF Splitting",
    shortTitle: "PDF Splitting",
    categoryCode: "cards",
    categoryName: "Online Card & PDF Centre",
    subCategory: "pdf_digital_services",
    subCategoryLabel: "PDF & Digital Services",
    iconKey: "pdf",
    description: "Assisted extraction of specific pages or splitting multi-page PDF files into individual documents.",
    purpose: "Separates specific chapters, pages, or certificates from a large PDF file.",
    isExistingReference: false,
    canonicalRoute: "/services/card-pdf/pdf-splitting/",
    officialAuthority: "User Store Digital Services",
    charges: { governmentFee: "Not applicable.", storeAssistanceCharge: "₹20.00 per splitting request." },
    processingTime: "5 to 10 minutes.",
    processingNote: "Extracts requested page ranges accurately.",
    faqs: [
      { question: "Can I extract specific pages from a large PDF?", answer: "Yes, staff can extract and save exact page ranges as requested." },
    ],
    relatedServiceSlugs: ["pdf-merging", "pdf-conversion"],
    searchKeywords: "pdf splitting extract pages separate pdf",
    verificationStatus: "verified",
    sourceReferences: ["User Store Service Catalog"],
    lastVerifiedDate: "2026-12-12",
    is_active: true,
  },
  {
    id: 517,
    slug: "image-to-pdf",
    name: "Image to PDF Conversion",
    shortTitle: "Image to PDF",
    categoryCode: "cards",
    categoryName: "Online Card & PDF Centre",
    subCategory: "pdf_digital_services",
    subCategoryLabel: "PDF & Digital Services",
    iconKey: "pdf",
    description: "Assisted conversion of JPG, PNG, or camera photos into standardized PDF document files.",
    purpose: "Converts snapshot photos of documents or certificates into professional PDF files.",
    isExistingReference: false,
    canonicalRoute: "/services/card-pdf/image-to-pdf/",
    officialAuthority: "User Store Digital Services",
    charges: { governmentFee: "Not applicable.", storeAssistanceCharge: "₹20.00 per request." },
    processingTime: "5 minutes.",
    processingNote: "Cropped and aligned for clarity.",
    faqs: [
      { question: "Can photos taken on my phone be turned into a PDF?", answer: "Yes, phone photos of documents are converted into clean PDF files." },
    ],
    relatedServiceSlugs: ["pdf-to-image", "pdf-conversion"],
    searchKeywords: "image to pdf jpg png photo convert to pdf",
    verificationStatus: "verified",
    sourceReferences: ["User Store Service Catalog"],
    lastVerifiedDate: "2026-12-12",
    is_active: true,
  },
  {
    id: 518,
    slug: "pdf-to-image",
    name: "PDF to Image Conversion",
    shortTitle: "PDF to Image",
    categoryCode: "cards",
    categoryName: "Online Card & PDF Centre",
    subCategory: "pdf_digital_services",
    subCategoryLabel: "PDF & Digital Services",
    iconKey: "pdf",
    description: "Assisted conversion of PDF document pages into high-resolution JPG or PNG image files.",
    purpose: "Converts PDF pages into image formats for social media sharing or photo printing.",
    isExistingReference: false,
    canonicalRoute: "/services/card-pdf/pdf-to-image/",
    officialAuthority: "User Store Digital Services",
    charges: { governmentFee: "Not applicable.", storeAssistanceCharge: "₹20.00 per request." },
    processingTime: "5 minutes.",
    processingNote: "High-resolution image export.",
    faqs: [
      { question: "Can PDF pages be converted to JPEG images?", answer: "Yes, PDF pages are exported as clean JPG or PNG images." },
    ],
    relatedServiceSlugs: ["image-to-pdf", "pdf-conversion"],
    searchKeywords: "pdf to image pdf to jpg convert pdf pages to picture",
    verificationStatus: "verified",
    sourceReferences: ["User Store Service Catalog"],
    lastVerifiedDate: "2026-12-12",
    is_active: true,
  },
  {
    id: 519,
    slug: "digital-document-printing",
    name: "Digital Document Printing",
    shortTitle: "Digital Printing",
    categoryCode: "cards",
    categoryName: "Online Card & PDF Centre",
    subCategory: "pdf_digital_services",
    subCategoryLabel: "PDF & Digital Services",
    iconKey: "print",
    description: "High-speed document printing for downloaded PDFs, certificates, and digital forms.",
    purpose: "Instantly prints digital documents retrieved from portals or storage.",
    isExistingReference: true,
    canonicalRoute: "/services/printing/pdf-document-printing/",
    officialAuthority: "User Store Print Desk",
    officialPortalRef: { label: "User Store Printing", url: "/services/printing/", authority: "User Store" },
    charges: { governmentFee: "Not applicable.", storeAssistanceCharge: "₹2.00 per B&W page / ₹10 per colour page." },
    processingTime: "Immediate.",
    processingNote: "Printed instantly on laser printers.",
    faqs: [
      { question: "Can I print documents directly after downloading?", answer: "Yes, downloaded PDF documents can be printed immediately." },
    ],
    relatedServiceSlugs: ["pdf-conversion", "pdf-merging"],
    searchKeywords: "digital document printing print pdf certificate copy",
    verificationStatus: "verified",
    sourceReferences: ["User Store Service Catalog"],
    lastVerifiedDate: "2026-12-12",
    is_active: true,
  },
];

export const proposedCardPdfCatalogEntries: CardPdfServiceDetail[] = [
  {
    id: 978,
    slug: "digilocker-fetch-assistance",
    name: "DigiLocker Document Retrieval Assistance",
    shortTitle: "DigiLocker Fetch",
    categoryCode: "cards",
    categoryName: "Online Card & PDF Centre",
    subCategory: "identity_downloads",
    subCategoryLabel: "Identity Card Downloads",
    iconKey: "download",
    description: "Proposed draft service entry for DigiLocker document pulling.",
    purpose: "Fetches verified documents from DigiLocker.",
    isExistingReference: false,
    officialAuthority: "NeGD / MeitY",
    charges: { governmentFee: "₹0", storeAssistanceCharge: STORE_PRICING_FALLBACK },
    processingTime: "10 mins",
    processingNote: "Proposed draft entry.",
    faqs: [],
    relatedServiceSlugs: ["aadhaar-card-pdf-download"],
    searchKeywords: "digilocker fetch documents",
    verificationStatus: "pending_client_confirmation",
    sourceReferences: ["https://www.digilocker.gov.in/"],
    lastVerifiedDate: "2026-12-12",
    is_active: false,
  },
];

export function getActiveCardPdfServices(): CardPdfServiceDetail[] {
  return cardPdfServicesList.filter((service) => service.is_active);
}

export function getCardPdfServiceBySlug(slug: string): CardPdfServiceDetail | undefined {
  const clean = slug.trim().toLowerCase();
  if (!clean) return undefined;
  return getActiveCardPdfServices().find(
    (service) => service.slug.toLowerCase() === clean,
  );
}

export function getRelatedCardPdfServices(
  service: CardPdfServiceDetail,
  limit = 3,
): CardPdfServiceDetail[] {
  const active = getActiveCardPdfServices();
  const bySlug = new Map(active.map((item) => [item.slug, item]));
  const picked: CardPdfServiceDetail[] = [];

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

export function filterCardPdfServices(
  subCategory: string,
  searchQuery: string,
): CardPdfServiceDetail[] {
  const cleanType = subCategory.trim().toLowerCase();
  const cleanQ = searchQuery
    .trim()
    .replace(/\s+/g, " ")
    .toLowerCase();

  const filtered = getActiveCardPdfServices().filter((service) => {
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
    ]
      .join(" ")
      .toLowerCase();
    return cleanQ.split(" ").every((token) => haystack.includes(token));
  });

  if (!cleanQ) return filtered;

  const scoreItem = (service: CardPdfServiceDetail): number => {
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
