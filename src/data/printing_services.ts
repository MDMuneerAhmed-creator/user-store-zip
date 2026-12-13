import {
  STORE_PRICING_FALLBACK,
  ServiceFaqItem,
  ServiceFeeStructure,
  ServicePortalReference,
  ServiceVerificationStatus,
} from "./csc_services.js";

export type PrintingSubCategoryCode =
  | "printing"
  | "photocopy_scanning"
  | "binding_lamination"
  | "document_assistance";

export interface PrintingServiceDetail {
  id: number;
  slug: string;
  name: string;
  shortTitle: string;
  categoryCode: "printing";
  categoryName: string;
  subCategory: PrintingSubCategoryCode;
  subCategoryLabel: string;
  iconKey:
    | "print"
    | "photocopy"
    | "scan"
    | "lamination"
    | "binding"
    | "photo"
    | "typing"
    | "formatting";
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

export interface PrintingSubCategoryOption {
  code: "" | PrintingSubCategoryCode;
  label: string;
}

export const PRINTING_SUB_CATEGORIES: PrintingSubCategoryOption[] = [
  { code: "", label: "All Printing & Xerox" },
  { code: "printing", label: "Printing Services" },
  { code: "photocopy_scanning", label: "Photocopy & Scanning" },
  { code: "binding_lamination", label: "Binding & Lamination" },
  { code: "document_assistance", label: "Document Assistance" },
];

export const printingServicesList: PrintingServiceDetail[] = [
  {
    id: 401,
    slug: "black-white-printing",
    name: "Black-and-White Printing",
    shortTitle: "B&W Printing",
    categoryCode: "printing",
    categoryName: "Xerox & Printing Services",
    subCategory: "printing",
    subCategoryLabel: "Printing Services",
    iconKey: "print",
    description:
      "High-speed laser black-and-white printouts on crisp 75 GSM A4 or Legal copier paper for documents, assignments, forms, and reports.",
    purpose:
      "Provides crisp, economical monochrome printing for everyday documents, study notes, tax forms, and official applications.",
    eligibility: [
      "Any customer requiring high-quality monochrome document printing from digital PDF, Word, or image files.",
    ],
    eligibilityNote: "Files can be shared via USB drive, WhatsApp, email, or brought on storage media.",
    requiredDocuments: [
      "Digital document file (PDF, DOCX, or image) or physical master copy",
    ],
    requiredDocumentsSummary: "PDF or digital document file.",
    applicationSteps: [
      "File submission: Bring your document file via USB or share via WhatsApp/email with User Store staff.",
      "Options selection: Specify A4 or Legal size, single-sided or double-sided, and number of copies.",
      "Print & collect: Staff print your documents immediately on high-speed laser printers.",
    ],
    charges: {
      governmentFee: "Not applicable (Store service).",
      storeAssistanceCharge: "₹2.00 per single-sided page (₹3.00 double-sided).",
      notes: "Bulk printing discounts apply for 100+ pages.",
    },
    processingTime: "Immediate on-the-spot printing (typically 1 to 5 minutes).",
    processingNote: "Large multi-volume print jobs completed while you wait.",
    officialPortal: {
      label: "User Store Print Desk",
      url: "https://wa.me/918099299492?text=Hello%20User%20Store%2C%20I%20would%20like%20to%20print%20documents.",
      authority: "User Store Digital Services",
    },
    faqs: [
      {
        question: "What file formats are accepted for black-and-white printing?",
        answer: "We accept PDF, Microsoft Word (DOCX), Excel, JPEG, PNG, and scanned image files.",
      },
      {
        question: "Can I print double-sided pages?",
        answer: "Yes, both single-sided and double-sided (duplex) printing options are available.",
      },
    ],
    relatedServiceSlugs: ["colour-printing", "pdf-document-printing", "black-white-photocopy"],
    searchKeywords: "black white printing b&w monochrome laser printout a4 legal document",
    verificationStatus: "verified",
    sourceReferences: ["User Store Service Catalog"],
    lastVerifiedDate: "2026-12-12",
    is_active: true,
  },
  {
    id: 402,
    slug: "colour-printing",
    name: "Colour Printing",
    shortTitle: "Colour Printing",
    categoryCode: "printing",
    categoryName: "Xerox & Printing Services",
    subCategory: "printing",
    subCategoryLabel: "Printing Services",
    iconKey: "print",
    description:
      "Vibrant high-resolution colour laser printing for presentations, certificates, colored charts, diagrams, and graphic files.",
    purpose:
      "Delivers high-fidelity color printouts for project reports, marketing flyers, certificates, and colorful study materials.",
    eligibility: ["Any customer requiring professional color laser printing."],
    eligibilityNote: "Supported on standard 75 GSM or premium 100 GSM paper.",
    requiredDocuments: ["Digital file in PDF, JPEG, PNG, or PPTX format"],
    requiredDocumentsSummary: "Digital colour document or image file.",
    applicationSteps: [
      "Submit file via USB or WhatsApp.",
      "Select paper weight and finish (matte/glossy options available).",
      "Print and inspect quality.",
    ],
    charges: {
      governmentFee: "Not applicable.",
      storeAssistanceCharge: "₹10.00 per standard A4 colour page.",
    },
    processingTime: "Immediate on-the-spot printing.",
    processingNote: "High-volume color printing completed promptly.",
    officialPortal: {
      label: "User Store Print Desk",
      url: "https://wa.me/918099299492?text=Hello%20User%20Store%2C%20I%20need%20colour%20printing.",
      authority: "User Store Digital Services",
    },
    faqs: [
      {
        question: "Is photo-quality paper available for color printing?",
        answer: "Yes, glossy photo paper and premium 100 GSM paper are available upon request.",
      },
    ],
    relatedServiceSlugs: ["black-white-printing", "passport-photo-printing", "colour-photocopy"],
    searchKeywords: "color printing colour print laser graphics presentation certificate",
    verificationStatus: "verified",
    sourceReferences: ["User Store Service Catalog"],
    lastVerifiedDate: "2026-12-12",
    is_active: true,
  },
  {
    id: 403,
    slug: "pdf-document-printing",
    name: "PDF & Document Printing",
    shortTitle: "PDF Printing",
    categoryCode: "printing",
    categoryName: "Xerox & Printing Services",
    subCategory: "printing",
    subCategoryLabel: "Printing Services",
    iconKey: "print",
    description:
      "Direct PDF document formatting, scaling, and printing from email attachments, WhatsApp, or cloud storage links.",
    purpose:
      "Prints multi-page PDF books, manuals, government application forms, and e-tickets accurately without formatting loss.",
    eligibility: ["Customers with PDF document files or web download links."],
    eligibilityNote: "Staff assist with scaling to fit A4 or Legal paper correctly.",
    requiredDocuments: ["PDF file or document link"],
    requiredDocumentsSummary: "PDF file.",
    applicationSteps: ["Share PDF file or email attachment.", "Confirm page range and copies.", "Print."],
    charges: {
      governmentFee: "Not applicable.",
      storeAssistanceCharge: "₹2.00 per B&W page / ₹10 per colour page.",
    },
    processingTime: "Immediate.",
    processingNote: "Assistance provided with password-protected PDF unlocking if required.",
    officialPortal: {
      label: "User Store Print Desk",
      url: "https://wa.me/918099299492?text=Hello%20User%20Store%2C%20I%20want%20to%20print%20a%20PDF%20document.",
      authority: "User Store Digital Services",
    },
    faqs: [
      {
        question: "Can you print password-protected PDFs?",
        answer: "Yes, provided you supply the unlock password to open and print the file.",
      },
    ],
    relatedServiceSlugs: ["black-white-printing", "colour-printing", "document-scanning"],
    searchKeywords: "pdf printing document print ebook manual attachment",
    verificationStatus: "verified",
    sourceReferences: ["User Store Service Catalog"],
    lastVerifiedDate: "2026-12-12",
    is_active: true,
  },
  {
    id: 404,
    slug: "passport-photo-printing",
    name: "Passport-Size Photo Printing",
    shortTitle: "Passport Photo Print",
    categoryCode: "printing",
    categoryName: "Xerox & Printing Services",
    subCategory: "printing",
    subCategoryLabel: "Printing Services",
    iconKey: "photo",
    description:
      "Instant passport-size and stamp-size photo printing on glossy photo paper cut to standard official dimensions (3.5cm x 4.5cm or 2in x 2in).",
    purpose:
      "Provides high-quality passport photographs for job applications, ID cards, exam forms, and visa submissions.",
    eligibility: ["Customers with a digital portrait photograph or camera capture."],
    eligibilityNote: "Standard sheet includes 8 or 12 passport photos.",
    requiredDocuments: ["Digital photo file or smartphone portrait"],
    requiredDocumentsSummary: "Digital photograph.",
    applicationSteps: ["Submit photo file.", "Select quantity (sheet of 8 or 12 photos).", "Print on glossy paper."],
    charges: {
      governmentFee: "Not applicable.",
      storeAssistanceCharge: "₹40.00 per photo sheet (8/12 copies).",
    },
    processingTime: "5 to 10 minutes.",
    processingNote: "Includes background adjustment and cropping assistance.",
    officialPortal: {
      label: "User Store Photo Desk",
      url: "https://wa.me/918099299492?text=Hello%20User%20Store%2C%20I%20need%20passport%20photo%20printing.",
      authority: "User Store Digital Services",
    },
    faqs: [
      {
        question: "How many photos come on one sheet?",
        answer: "A standard 4x6 photo sheet includes 8 standard passport-size photos or 12 stamp-size photos.",
      },
    ],
    relatedServiceSlugs: ["colour-printing", "document-scanning", "id-card-lamination"],
    searchKeywords: "passport photo printing pictures portrait glossy sheet",
    verificationStatus: "verified",
    sourceReferences: ["User Store Service Catalog"],
    lastVerifiedDate: "2026-12-12",
    is_active: true,
  },
  {
    id: 405,
    slug: "black-white-photocopy",
    name: "Black-and-White Photocopy",
    shortTitle: "B&W Photocopy",
    categoryCode: "printing",
    categoryName: "Xerox & PrintingServices",
    subCategory: "photocopy_scanning",
    subCategoryLabel: "Photocopy & Scanning",
    iconKey: "photocopy",
    description:
      "High-speed monochrome photocopying (Xerox) of textbooks, certificates, ID cards, and official documents.",
    purpose: "Duplicates physical papers instantly for administrative, legal, and academic submissions.",
    eligibility: ["Any customer with physical master documents."],
    eligibilityNote: "Available in A4, A3, and Legal sizes.",
    requiredDocuments: ["Original physical document master"],
    requiredDocumentsSummary: "Original paper document.",
    applicationSteps: ["Hand original document to staff.", "Specify quantity and paper size.", "Receive copies."],
    charges: {
      governmentFee: "Not applicable.",
      storeAssistanceCharge: "₹2.00 per page (B&W photocopy).",
    },
    processingTime: "Immediate.",
    processingNote: "Bulk photocopying completed instantly on high-speed copiers.",
    officialPortal: {
      label: "User Store Xerox Desk",
      url: "https://wa.me/918099299492?text=Hello%20User%20Store%2C%20I%20need%20black%20and%20white%20photocopy.",
      authority: "User Store Digital Services",
    },
    faqs: [
      {
        question: "Can you photocopy both sides of an ID card onto a single page?",
        answer: "Yes, front and back of Aadhaar, PAN, or voter cards can be copied onto one side of a page.",
      },
    ],
    relatedServiceSlugs: ["colour-photocopy", "document-scanning", "black-white-printing"],
    searchKeywords: "xerox photocopy black white duplicate copy papers",
    verificationStatus: "verified",
    sourceReferences: ["User Store Service Catalog"],
    lastVerifiedDate: "2026-12-12",
    is_active: true,
  },
  {
    id: 406,
    slug: "colour-photocopy",
    name: "Colour Photocopy",
    shortTitle: "Colour Photocopy",
    categoryCode: "printing",
    categoryName: "Xerox & Printing Services",
    subCategory: "photocopy_scanning",
    subCategoryLabel: "Photocopy & Scanning",
    iconKey: "photocopy",
    description: "High-fidelity color photocopying for ID cards, colored certificates, brochures, and artwork.",
    purpose: "Accurately duplicates colored documents and photo IDs with rich color reproduction.",
    eligibility: ["Customers with physical color master documents."],
    eligibilityNote: "High-resolution color scanner and laser printer reproduction.",
    requiredDocuments: ["Original physical color document"],
    requiredDocumentsSummary: "Original color document.",
    applicationSteps: ["Provide original document.", "Select color photocopy mode.", "Collect copies."],
    charges: {
      governmentFee: "Not applicable.",
      storeAssistanceCharge: "₹10.00 per colour photocopy page.",
    },
    processingTime: "Immediate.",
    processingNote: "Maintains original color fidelity and text sharpness.",
    officialPortal: {
      label: "User Store Xerox Desk",
      url: "https://wa.me/918099299492?text=Hello%20User%20Store%2C%20I%20need%20colour%20photocopy.",
      authority: "User Store Digital Services",
    },
    faqs: [
      {
        question: "Can you photocopy color certificates and marksheets?",
        answer: "Yes, high-resolution color photocopying reproduces marksheets and certificates with high clarity.",
      },
    ],
    relatedServiceSlugs: ["black-white-photocopy", "colour-printing", "document-scanning"],
    searchKeywords: "color photocopy xerox coloured certificate id duplication",
    verificationStatus: "verified",
    sourceReferences: ["User Store Service Catalog"],
    lastVerifiedDate: "2026-12-12",
    is_active: true,
  },
  {
    id: 407,
    slug: "document-scanning",
    name: "Document Scanning & Scan to PDF",
    shortTitle: "Document Scanning",
    categoryCode: "printing",
    categoryName: "Xerox & Printing Services",
    subCategory: "photocopy_scanning",
    subCategoryLabel: "Photocopy & Scanning",
    iconKey: "scan",
    description:
      "High-resolution flatbed and ADF document scanning with conversion to clean PDF files sent via WhatsApp, email, or saved to USB.",
    purpose: "Digitizes paper documents, certificates, and records for online portal applications and secure storage.",
    eligibility: ["Customers with physical paper documents requiring digital conversion."],
    eligibilityNote: "Scanned at 300-600 DPI in PDF, JPEG, or PNG format.",
    requiredDocuments: ["Physical paper documents"],
    requiredDocumentsSummary: "Physical documents.",
    applicationSteps: ["Bring documents to store.", "Staff scan documents at high resolution.", "Receive PDF file via WhatsApp, email, or USB."],
    charges: {
      governmentFee: "Not applicable.",
      storeAssistanceCharge: "₹5.00 per scanned page.",
    },
    processingTime: "Immediate on-the-spot scanning.",
    processingNote: "Multi-page documents combined into a single searchable PDF file.",
    officialPortal: {
      label: "User Store Digital Desk",
      url: "https://wa.me/918099299492?text=Hello%20User%20Store%2C%20I%20need%20document%20scanning.",
      authority: "User Store Digital Services",
    },
    faqs: [
      {
        question: "How do I receive my scanned PDF files?",
        answer: "Files can be sent directly to your WhatsApp number, emailed, or transferred to your USB flash drive.",
      },
    ],
    relatedServiceSlugs: ["pdf-document-printing", "black-white-photocopy", "document-formatting"],
    searchKeywords: "scan to pdf document scanning digital convert paper",
    verificationStatus: "verified",
    sourceReferences: ["User Store Service Catalog"],
    lastVerifiedDate: "2026-12-12",
    is_active: true,
  },
  {
    id: 408,
    slug: "document-lamination",
    name: "Document Lamination",
    shortTitle: "Document Lamination",
    categoryCode: "printing",
    categoryName: "Xerox & Printing Services",
    subCategory: "binding_lamination",
    subCategoryLabel: "Binding & Lamination",
    iconKey: "lamination",
    description:
      "Thermal pouch lamination for A4, A5, and Legal documents to protect against moisture, wear, and tearing.",
    purpose: "Preserves important certificates, marksheets, bills, and notices permanently.",
    eligibility: ["Customers with paper documents requiring protective lamination."],
    eligibilityNote: "Uses high-clarity thermal pouches.",
    requiredDocuments: ["Paper document master"],
    requiredDocumentsSummary: "Paper document.",
    applicationSteps: ["Provide document.", "Staff insert into thermal pouch and pass through heated laminator.", "Receive laminated document."],
    charges: {
      governmentFee: "Not applicable.",
      storeAssistanceCharge: "₹20.00 per A4 sheet lamination.",
    },
    processingTime: "2 to 3 minutes.",
    processingNote: "Professional bubble-free lamination.",
    officialPortal: {
      label: "User Store Binding Desk",
      url: "https://wa.me/918099299492?text=Hello%20User%20Store%2C%20I%20need%20document%20lamination.",
      authority: "User Store Digital Services",
    },
    faqs: [
      {
        question: "Can laminated documents be unlaminated if needed?",
        answer: "Thermal lamination is permanent and bonds tightly to paper; removal may risk damaging the paper.",
      },
    ],
    relatedServiceSlugs: ["id-card-lamination", "spiral-binding", "document-scanning"],
    searchKeywords: "lamination document thermal pouch protect certificate",
    verificationStatus: "verified",
    sourceReferences: ["User Store Service Catalog"],
    lastVerifiedDate: "2026-12-12",
    is_active: true,
  },
  {
    id: 409,
    slug: "id-card-lamination",
    name: "ID Card Lamination",
    shortTitle: "ID Lamination",
    categoryCode: "printing",
    categoryName: "Xerox & Printing Services",
    subCategory: "binding_lamination",
    subCategoryLabel: "Binding & Lamination",
    iconKey: "lamination",
    description:
      "Pocket-size thermal lamination for Aadhaar cards, PAN cards, voter IDs, debit cards, and identity badges.",
    purpose: "Protects pocket identity cards against water damage, fading, and bending.",
    eligibility: ["Customers with ID cards."],
    eligibilityNote: "Custom-fit pouch size for pocket cards.",
    requiredDocuments: ["Identity card"],
    requiredDocumentsSummary: "ID card.",
    applicationSteps: ["Provide ID card.", "Thermal pouch lamination.", "Trimmed clean edges."],
    charges: {
      governmentFee: "Not applicable.",
      storeAssistanceCharge: "₹10.00 per ID card.",
    },
    processingTime: "1 to 2 minutes.",
    processingNote: "Sturdy pocket-size finish.",
    officialPortal: {
      label: "User Store Binding Desk",
      url: "https://wa.me/918099299492?text=Hello%20User%20Store%2C%20I%20need%20ID%20card%20lamination.",
      authority: "User Store Digital Services",
    },
    faqs: [
      {
        question: "Does lamination obscure QR codes on Aadhaar or PAN cards?",
        answer: "No, we use high-transparency thermal pouches that keep QR codes fully scannable.",
      },
    ],
    relatedServiceSlugs: ["document-lamination", "pvc-card-print", "passport-photo-printing"],
    searchKeywords: "id card lamination pocket pouch aadhaar pan voter badge",
    verificationStatus: "verified",
    sourceReferences: ["User Store Service Catalog"],
    lastVerifiedDate: "2026-12-12",
    is_active: true,
  },
  {
    id: 410,
    slug: "spiral-binding",
    name: "Spiral Binding",
    shortTitle: "Spiral Binding",
    categoryCode: "printing",
    categoryName: "Xerox & Printing Services",
    subCategory: "binding_lamination",
    subCategoryLabel: "Binding & Lamination",
    iconKey: "binding",
    description:
      "Durable plastic comb/spiral binding with transparent front cover and solid black back card for reports, notes, and booklets.",
    purpose: "Organizes loose printed pages into professional, flat-opening bound notebooks and reports.",
    eligibility: ["Customers with printed page stacks."],
    eligibilityNote: "Supports up to 250+ pages per volume with transparent protective covers.",
    requiredDocuments: ["Printed document pages or PDF file for printing & binding"],
    requiredDocumentsSummary: "Printed document pages.",
    applicationSteps: ["Provide pages or print at store.", "Select front/back covers.", "Punch and insert spiral comb."],
    charges: {
      governmentFee: "Not applicable.",
      storeAssistanceCharge: "₹30.00 to ₹60.00 depending on page thickness.",
    },
    processingTime: "5 to 10 minutes.",
    processingNote: "Clean punch and professional binding.",
    officialPortal: {
      label: "User Store Binding Desk",
      url: "https://wa.me/918099299492?text=Hello%20User%20Store%2C%20I%20need%20spiral%20binding.",
      authority: "User Store Digital Services",
    },
    faqs: [
      {
        question: "What is the maximum page capacity for spiral binding?",
        answer: "Spiral binding comfortably holds up to 250-300 standard A4 pages.",
      },
    ],
    relatedServiceSlugs: ["project-report-binding", "document-lamination", "black-white-printing"],
    searchKeywords: "spiral binding book notebook report project cover",
    verificationStatus: "verified",
    sourceReferences: ["User Store Service Catalog"],
    lastVerifiedDate: "2026-12-12",
    is_active: true,
  },
  {
    id: 411,
    slug: "document-formatting",
    name: "Document Formatting & Typing",
    shortTitle: "Document Formatting",
    categoryCode: "printing",
    categoryName: "Xerox & Printing Services",
    subCategory: "document_assistance",
    subCategoryLabel: "Document Assistance",
    iconKey: "formatting",
    description:
      "Professional Microsoft Word and PDF document formatting, font styling, margin adjustment, and layout correction.",
    purpose: "Transforms messy documents into clean, professional-looking typed papers ready for printing or submission.",
    eligibility: ["Customers requiring document typing or formatting assistance."],
    eligibilityNote: "Performed by experienced store assistants.",
    requiredDocuments: ["Draft text, handwritten notes, or raw file"],
    requiredDocumentsSummary: "Draft text or notes.",
    applicationSteps: ["Provide text or notes.", "Staff format layout, headings, and spacing.", "Review and print."],
    charges: {
      governmentFee: "Not applicable.",
      storeAssistanceCharge: "₹50.00 onwards per document formatting task.",
    },
    processingTime: "15 to 30 minutes depending on complexity.",
    processingNote: "Delivered as formatted Word/PDF files.",
    officialPortal: {
      label: "User Store Digital Desk",
      url: "https://wa.me/918099299492?text=Hello%20User%20Store%2C%20I%20need%20document%20formatting%20assistance.",
      authority: "User Store Digital Services",
    },
    faqs: [
      {
        question: "Can you type handwritten notes into a Word document?",
        answer: "Yes, we provide typing and formatting assistance for handwritten notes and letters.",
      },
    ],
    relatedServiceSlugs: ["resume-formatting", "application-letter-typing", "pdf-document-printing"],
    searchKeywords: "document formatting typing ms word layout edit notes",
    verificationStatus: "verified",
    sourceReferences: ["User Store Service Catalog"],
    lastVerifiedDate: "2026-12-12",
    is_active: true,
  },
  {
    id: 412,
    slug: "resume-formatting",
    name: "Resume & CV Formatting",
    shortTitle: "Resume Formatting",
    categoryCode: "printing",
    categoryName: "Xerox & Printing Services",
    subCategory: "document_assistance",
    subCategoryLabel: "Document Assistance",
    iconKey: "typing",
    description:
      "Professional resume and Curriculum Vitae (CV) creation, layout design, spell-checking, and formatting for job seekers.",
    purpose: "Builds clean, professional, ATS-friendly job resumes and CVs.",
    eligibility: ["Job seekers requiring professional resume design and printout."],
    eligibilityNote: "Includes multiple professional templates.",
    requiredDocuments: ["Existing CV draft or career details (education, experience, skills)"],
    requiredDocumentsSummary: "Career details or draft CV.",
    applicationSteps: ["Provide your career details.", "Staff format into clean professional layout.", "Export PDF & print copies."],
    charges: {
      governmentFee: "Not applicable.",
      storeAssistanceCharge: "₹100.00 for resume formatting and 2 printed copies.",
    },
    processingTime: "20 to 30 minutes.",
    processingNote: "Delivered with printed copies and PDF file.",
    officialPortal: {
      label: "User Store Career Desk",
      url: "https://wa.me/918099299492?text=Hello%20User%20Store%2C%20I%20need%20resume%20formatting%20assistance.",
      authority: "User Store Digital Services",
    },
    faqs: [
      {
        question: "Will I get printed copies of my resume?",
        answer: "Yes, resume formatting includes 2 high-quality printed copies plus the digital PDF file.",
      },
    ],
    relatedServiceSlugs: ["document-formatting", "application-letter-typing", "colour-printing"],
    searchKeywords: "resume cv formatting job application jobseeker career print",
    verificationStatus: "verified",
    sourceReferences: ["User Store Service Catalog"],
    lastVerifiedDate: "2026-12-12",
    is_active: true,
  },
];

export const proposedPrintingCatalogEntries: PrintingServiceDetail[] = [
  {
    id: 971,
    slug: "project-report-binding",
    name: "Project and Report Hardbound Binding",
    shortTitle: "Hardbound Binding",
    categoryCode: "printing",
    categoryName: "Xerox & Printing Services",
    subCategory: "binding_lamination",
    subCategoryLabel: "Binding & Lamination",
    iconKey: "binding",
    description: "Proposed draft service entry for gold-foiled hardbound thesis and project binding.",
    purpose: "Provides hardcover thesis binding for academic submissions.",
    eligibility: ["Students and researchers."],
    eligibilityNote: "Proposed draft entry — pending User Store confirmation.",
    requiredDocuments: ["Printed project report pages"],
    requiredDocumentsSummary: "Project report pages.",
    applicationSteps: ["Submit pages for hardbound cover binding"],
    charges: { governmentFee: "Not applicable.", storeAssistanceCharge: STORE_PRICING_FALLBACK },
    processingTime: "1 to 2 days.",
    processingNote: "Requires advanced binding binder.",
    officialPortal: { label: "User Store Binding Desk", url: "https://wa.me/918099299492", authority: "User Store" },
    faqs: [],
    relatedServiceSlugs: ["spiral-binding"],
    searchKeywords: "hardbound thesis project report binding",
    verificationStatus: "pending_client_confirmation",
    sourceReferences: ["User Store Service Catalog"],
    lastVerifiedDate: "2026-12-12",
    is_active: false,
  },
  {
    id: 972,
    slug: "application-letter-typing",
    name: "Application and Formal Letter Typing",
    shortTitle: "Letter Typing",
    categoryCode: "printing",
    categoryName: "Xerox & Printing Services",
    subCategory: "document_assistance",
    subCategoryLabel: "Document Assistance",
    iconKey: "typing",
    description: "Proposed draft service entry for formal application letter typing.",
    purpose: "Types formal job applications and leave letters.",
    eligibility: ["General customers."],
    eligibilityNote: "Proposed draft entry — pending User Store confirmation.",
    requiredDocuments: ["Letter content / points"],
    requiredDocumentsSummary: "Letter points.",
    applicationSteps: ["Type letter and print"],
    charges: { governmentFee: "Not applicable.", storeAssistanceCharge: STORE_PRICING_FALLBACK },
    processingTime: "10 mins.",
    processingNote: "Covered under document formatting.",
    officialPortal: { label: "User Store Desk", url: "https://wa.me/918099299492", authority: "User Store" },
    faqs: [],
    relatedServiceSlugs: ["document-formatting"],
    searchKeywords: "application letter typing formal",
    verificationStatus: "pending_client_confirmation",
    sourceReferences: ["User Store Service Catalog"],
    lastVerifiedDate: "2026-12-12",
    is_active: false,
  },
  {
    id: 973,
    slug: "project-assignment-formatting",
    name: "Project and Assignment Formatting",
    shortTitle: "Assignment Formatting",
    categoryCode: "printing",
    categoryName: "Xerox & Printing Services",
    subCategory: "document_assistance",
    subCategoryLabel: "Document Assistance",
    iconKey: "formatting",
    description: "Proposed draft service entry for academic assignment formatting.",
    purpose: "Formats school and college assignments.",
    eligibility: ["Students."],
    eligibilityNote: "Proposed draft entry — pending User Store confirmation.",
    requiredDocuments: ["Assignment notes"],
    requiredDocumentsSummary: "Assignment notes.",
    applicationSteps: ["Format assignment document"],
    charges: { governmentFee: "Not applicable.", storeAssistanceCharge: STORE_PRICING_FALLBACK },
    processingTime: "20 mins.",
    processingNote: "Covered under document formatting.",
    officialPortal: { label: "User Store Desk", url: "https://wa.me/918099299492", authority: "User Store" },
    faqs: [],
    relatedServiceSlugs: ["document-formatting"],
    searchKeywords: "assignment project formatting school college",
    verificationStatus: "pending_client_confirmation",
    sourceReferences: ["User Store Service Catalog"],
    lastVerifiedDate: "2026-12-12",
    is_active: false,
  },
  {
    id: 974,
    slug: "scan-to-pdf",
    name: "Scan to Multi-Page PDF",
    shortTitle: "Scan to PDF",
    categoryCode: "printing",
    categoryName: "Xerox & Printing Services",
    subCategory: "photocopy_scanning",
    subCategoryLabel: "Photocopy & Scanning",
    iconKey: "scan",
    description: "Proposed draft service entry for advanced multi-page PDF batch scanning.",
    purpose: "Batch scans large document folders into compressed PDFs.",
    eligibility: ["Customers with large document stacks."],
    eligibilityNote: "Proposed draft entry — pending User Store confirmation.",
    requiredDocuments: ["Document bundle"],
    requiredDocumentsSummary: "Document bundle.",
    applicationSteps: ["Batch scan to PDF"],
    charges: { governmentFee: "Not applicable.", storeAssistanceCharge: STORE_PRICING_FALLBACK },
    processingTime: "10 mins.",
    processingNote: "Covered under document scanning.",
    officialPortal: { label: "User Store Desk", url: "https://wa.me/918099299492", authority: "User Store" },
    faqs: [],
    relatedServiceSlugs: ["document-scanning"],
    searchKeywords: "scan to pdf batch multi-page",
    verificationStatus: "pending_client_confirmation",
    sourceReferences: ["User Store Service Catalog"],
    lastVerifiedDate: "2026-12-12",
    is_active: false,
  },
];

export function getActivePrintingServices(): PrintingServiceDetail[] {
  return printingServicesList.filter((service) => service.is_active);
}

export function getPrintingServiceBySlug(slug: string): PrintingServiceDetail | undefined {
  const clean = slug.trim().toLowerCase();
  if (!clean) return undefined;
  return getActivePrintingServices().find(
    (service) => service.slug.toLowerCase() === clean,
  );
}

export function getRelatedPrintingServices(
  service: PrintingServiceDetail,
  limit = 3,
): PrintingServiceDetail[] {
  const active = getActivePrintingServices();
  const bySlug = new Map(active.map((item) => [item.slug, item]));
  const picked: PrintingServiceDetail[] = [];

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

export function filterPrintingServices(
  subCategory: string,
  searchQuery: string,
): PrintingServiceDetail[] {
  const cleanType = subCategory.trim().toLowerCase();
  const cleanQ = searchQuery
    .trim()
    .replace(/\s+/g, " ")
    .toLowerCase();

  const filtered = getActivePrintingServices().filter((service) => {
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

  const scoreItem = (service: PrintingServiceDetail): number => {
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
