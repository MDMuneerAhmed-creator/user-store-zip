import {
  STORE_PRICING_FALLBACK,
  ServiceFaqItem,
  ServiceFeeStructure,
  ServicePortalReference,
  ServiceVerificationStatus,
} from "./csc_services.js";

export type RtoSubCategoryCode =
  | "learners_licence"
  | "driving_licence"
  | "vehicle_registration"
  | "other_rto";

export interface DocumentChecklistItem {
  label: string;
  requirement: "mandatory" | "conditional";
}

export interface RtoServiceDetail {
  id: number;
  slug: string;
  name: string;
  shortTitle: string;
  categoryCode: "rto";
  categoryName: string;
  subCategory: RtoSubCategoryCode;
  subCategoryLabel: string;
  iconKey:
    | "learners"
    | "driving_licence"
    | "renewal"
    | "duplicate_dl"
    | "address"
    | "transfer"
    | "duplicate_rc"
    | "noc"
    | "echallan"
    | "vehicle_info"
    | "rto_generic";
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

export interface RtoSubCategoryOption {
  code: "" | RtoSubCategoryCode;
  label: string;
}

export const RTO_SUB_CATEGORIES: RtoSubCategoryOption[] = [
  { code: "", label: "All RTO Services" },
  { code: "learners_licence", label: "Learner's Licence" },
  { code: "driving_licence", label: "Driving Licence" },
  { code: "vehicle_registration", label: "Vehicle Registration" },
  { code: "other_rto", label: "Other RTO Services" },
];

export const rtoServicesList: RtoServiceDetail[] = [
  {
    id: 201,
    slug: "learners-licence",
    name: "New Learner's Licence Application",
    shortTitle: "Learner's Licence",
    categoryCode: "rto",
    categoryName: "Driving Licence & RTO",
    subCategory: "learners_licence",
    subCategoryLabel: "Learner's Licence",
    iconKey: "learners",
    description:
      "Guided Form 2 preparation, Aadhaar e-KYC setup, document verification, and online road-safety test support for a new Learner's Licence on Sarathi Parivahan.",
    purpose:
      "Authorizes an applicant to practise driving on public roads with an eligible licensed driver (and L-plate markings) for 6 months before appearing for a permanent Driving Licence test.",
    eligibility: [
      "Minimum age 18 years for a Motorcycle With Gear (MCWG) or Light Motor Vehicle (LMV) non-transport licence under Section 4 of the Motor Vehicles Act.",
      "Minimum age 16 years for a motorcycle without gear (engine capacity not exceeding 50cc), subject to written parent or guardian consent.",
      "Minimum age 20 years for a transport/commercial vehicle licence category.",
      "Must hold valid identity, age, and residential address proof within the mapped Assam DTO/RTO jurisdiction.",
    ],
    eligibilityNote:
      "A Learner's Licence (Form 3) remains valid for 6 months from the date of issue under Section 14 of the Motor Vehicles Act; final approval rests with the licensing authority.",
    requiredDocuments: [
      "Passport-size photograph and scanned signature of the applicant",
      "Proof of age (Birth Certificate, HSLC Admit Card/Certificate, PAN Card, or Passport)",
      "Proof of address (Aadhaar Card, Voter ID, Passport, or recent utility bill)",
      "Self-declaration of physical fitness (Form 1) completed during application",
      "Medical Certificate (Form 1A) signed by a registered medical practitioner — required if aged 40 years or above, or applying for a transport class",
      "Parent/guardian written consent declaration — required only for applicants aged 16–17 applying for a gearless two-wheeler (up to 50cc)",
    ],
    documentChecklist: [
      {
        label: "Passport-size photograph and clear scanned signature on white paper",
        requirement: "mandatory",
      },
      {
        label: "Age proof (Birth Certificate, HSLC Admit Card/Certificate, PAN Card, or Passport)",
        requirement: "mandatory",
      },
      {
        label: "Current address proof (Aadhaar Card, Voter ID, Passport, or official utility bill)",
        requirement: "mandatory",
      },
      {
        label: "Physical fitness self-declaration (Form 1) confirmed during online entry",
        requirement: "mandatory",
      },
      {
        label: "Medical Certificate (Form 1A) from a registered medical practitioner (if aged 40+ or applying for transport category)",
        requirement: "conditional",
      },
      {
        label: "Parent or legal guardian consent declaration (if aged 16–17 applying for <50cc gearless motorcycle)",
        requirement: "conditional",
      },
    ],
    requiredDocumentsSummary:
      "Photo, signature, age proof, address proof, Form 1 fitness declaration; Form 1A if aged 40+.",
    applicationSteps: [
      "Document preparation: Bring original age and address proofs, photo, and Form 1A (if aged 40+ or transport) to User Store for verification and compliant scanning.",
      "Online application submission: Staff select Assam and your DTO/RTO on Sarathi Parivahan, complete Aadhaar e-KYC (or document upload), and fill Form 2.",
      "Government fee payment: Pay the prescribed CMVR Rule 32 Learner's Licence and test fees online and save the payment receipt.",
      "Online tutorial & LL test: Watch the mandatory road-safety video tutorial and complete the online Learner's Licence screening test (or book a DTO slot if applying via non-Aadhaar route).",
      "RTO visit (if applicable): Applicants opting for non-Aadhaar verification or flagged by the DTO visit the Assam DTO/RTO on the scheduled date with original documents.",
      "Issuance & printout: Track status on Sarathi using your Application Number and print the approved Learner's Licence PDF once issued.",
    ],
    charges: {
      governmentFee:
        "Under CMVR Rule 32: ₹150 per vehicle class (issue of Learner's Licence) + ₹50 LL test/repeat test fee, plus applicable state/portal service charges. Confirm exact fee breakup on Sarathi Parivahan.",
      storeAssistanceCharge: STORE_PRICING_FALLBACK,
      notes:
        "Government fees vary if you apply for multiple vehicle classes (e.g., MCWG + LMV together) and are separate from User Store assistance charges.",
    },
    processingTime:
      "Often approved immediately or within 1 to 7 working days after passing the online LL test and e-KYC verification (longer if physical DTO verification is required).",
    processingNote:
      "Aadhaar e-KYC applications are generally processed facelessly; non-Aadhaar applications depend on Assam DTO document scrutiny.",
    officialPortal: {
      label: "Sarathi Parivahan Official Portal",
      url: "https://sarathi.parivahan.gov.in/",
      authority: "Ministry of Road Transport & Highways (MoRTH)",
    },
    secondaryPortal: {
      label: "Transport Department, Assam",
      url: "https://transport.assam.gov.in/",
      authority: "Government of Assam",
    },
    faqs: [
      {
        question: "What is the minimum age to apply for a Learner's Licence?",
        answer:
          "You must be at least 18 years old for a regular motorcycle with gear or car (LMV), 16 years old (with guardian consent) for a gearless two-wheeler up to 50cc, and 20 years old for a transport vehicle.",
      },
      {
        question: "Do I have to visit the RTO/DTO in person for a Learner's Licence?",
        answer:
          "If your Aadhaar is linked to an active mobile number and accepted for e-KYC in Assam, the Learner's Licence test can usually be completed online without visiting the DTO. Otherwise, a scheduled DTO visit with originals is required.",
      },
      {
        question: "How long is a Learner's Licence valid?",
        answer:
          "Under Section 14 of the Motor Vehicles Act, a Learner's Licence is valid for 6 months from the date of issue. You can apply for a permanent Driving Licence after completing at least 30 days.",
      },
      {
        question: "What happens if I do not pass the online LL test?",
        answer:
          "You can schedule a re-test on Sarathi Parivahan by paying the prescribed ₹50 repeat test fee under CMVR Rule 32.",
      },
      {
        question: "Can User Store assist with Aadhaar e-KYC and scanning?",
        answer:
          "Yes. User Store helps review your documents, resize photo/signature files, complete the Sarathi form accurately, and guide you on the fee payment and tutorial steps.",
      },
    ],
    relatedServiceSlugs: [
      "new-driving-licence",
      "driving-licence-renewal",
      "vehicle-rc-information",
    ],
    searchKeywords:
      "ll learner licence learners license form 2 sarathi parivahan assam dto tutorial age 16 18",
    verificationStatus: "verified",
    sourceReferences: [
      "https://sarathi.parivahan.gov.in/",
      "https://parivahan.gov.in/",
      "Motor Vehicles Act 1988 (Sections 4 & 14) & CMVR 1989 Rule 32",
    ],
    lastVerifiedDate: "2026-12-12",
    is_active: true,
  },
  {
    id: 202,
    slug: "new-driving-licence",
    name: "New Driving Licence Application",
    shortTitle: "New Driving Licence",
    categoryCode: "rto",
    categoryName: "Driving Licence & RTO",
    subCategory: "driving_licence",
    subCategoryLabel: "Driving Licence",
    iconKey: "driving_licence",
    description:
      "Complete Sarathi application preparation, driving test slot booking, and document folder verification for obtaining a permanent Driving Licence after holding a Learner's Licence.",
    purpose:
      "Grants a permanent Driving Licence (Form 7 Smart Card & digital DL) authorizing independent driving for the approved vehicle class across India.",
    eligibility: [
      "Must hold an active Learner's Licence for at least 30 days and apply before its 6-month expiry.",
      "Minimum age 18 years for private non-transport classes (MCWG/LMV) and 20 years for transport classes.",
      "Must appear in person at the mapped Assam DTO/RTO driving track for the practical competence test (unless exempted via an accredited driver training centre under CMVR Rules 31B–31J).",
    ],
    eligibilityNote:
      "Driving competence assessment and biometric capture require in-person attendance at the DTO/RTO; User Store cannot bypass the official driving test.",
    requiredDocuments: [
      "Valid Learner's Licence (held for minimum 30 days and within 6-month validity)",
      "Identity and address proof originals (Aadhaar, Voter ID, Passport, or utility bill)",
      "Passport-size photographs and signature (if requested during DTO biometrics)",
      "Valid RC, Insurance, and PUC certificate of the vehicle used for the driving test",
      "Medical Certificate (Form 1A) if aged 40+ or applying for transport category",
      "Driving school certificate (Form 5) if applying for transport class or accredited school route",
    ],
    documentChecklist: [
      {
        label: "Valid Learner's Licence (at least 30 days old and not expired)",
        requirement: "mandatory",
      },
      {
        label: "Original Identity & Address proof (Aadhaar Card, Voter ID, or Passport)",
        requirement: "mandatory",
      },
      {
        label: "Valid Registration Certificate (RC), Insurance, and PUC of the test vehicle",
        requirement: "mandatory",
      },
      {
        label: "Passport-size photographs and printed Sarathi application & slot booking receipt",
        requirement: "mandatory",
      },
      {
        label: "Medical Certificate Form 1A (if aged 40+ or applying for transport vehicle DL)",
        requirement: "conditional",
      },
      {
        label: "Driving Training Certificate Form 5 (mandatory for transport category or accredited centre route)",
        requirement: "conditional",
      },
    ],
    requiredDocumentsSummary:
      "Active LL (30+ days), original ID/address proofs, slot receipt, and test vehicle RC/Insurance/PUC.",
    applicationSteps: [
      "Eligibility & document check: Confirm your Learner's Licence has completed 30 days and organize original ID, address proof, and test vehicle papers.",
      "Online Sarathi submission: Enter your LL number on Sarathi Parivahan, select the vehicle classes, and submit the permanent DL application.",
      "Government fee payment: Pay the driving test fee, DL issue fee, and Smart Card fee online and download the fee receipt.",
      "Test slot appointment: Book a convenient Driving Skill Test slot at your local Assam DTO/RTO.",
      "In-person RTO visit & practical test: Visit the DTO/RTO on the appointment date with original documents and a compliant test vehicle for biometric capture and driving test.",
      "Tracking & DL issuance: Track application approval on Sarathi; download your digital DL via DigiLocker/mParivahan or receive the printed Smart Card by post.",
    ],
    charges: {
      governmentFee:
        "Under CMVR Rule 32: ₹300 driving test fee per vehicle class + ₹200 DL issue fee + ₹200 Form 7 Smart Card fee, plus applicable state service/postal charges. Verify exact payable total on Sarathi.",
      storeAssistanceCharge: STORE_PRICING_FALLBACK,
      notes:
        "Repeat test attempts (if required) attract the ₹300 driving test fee per class under CMVR Rule 32.",
    },
    processingTime:
      "Typically 7 to 30 working days after passing the practical driving test and DTO approval (dispatch time for physical Smart Card depends on India Post / DTO printing).",
    processingNote:
      "Digital Driving Licence reflects on Sarathi / mParivahan / DigiLocker promptly after DTO approval.",
    officialPortal: {
      label: "Sarathi Parivahan Official Portal",
      url: "https://sarathi.parivahan.gov.in/",
      authority: "Ministry of Road Transport & Highways (MoRTH)",
    },
    secondaryPortal: {
      label: "Transport Department, Assam",
      url: "https://transport.assam.gov.in/",
      authority: "Government of Assam",
    },
    faqs: [
      {
        question: "When can I apply for a permanent Driving Licence after getting an LL?",
        answer:
          "You can apply after holding your Learner's Licence for at least 30 days, and you must complete the application before the LL expires at 6 months.",
      },
      {
        question: "Is visiting the RTO/DTO mandatory for a permanent Driving Licence?",
        answer:
          "Yes. You must visit the mapped Assam DTO/RTO on your booked appointment slot for original document check, biometrics, and the practical driving test.",
      },
      {
        question: "How long is a new non-transport Driving Licence valid?",
        answer:
          "Under Section 14 of the Motor Vehicles Act (amended), a private/non-transport DL is valid until age 40 if issued before age 30, for 10 years if issued between ages 30–50, until age 60 for ages 50–55, and for 5 years if aged 55 or above. Transport DLs are valid for 5 years (3 years for hazardous goods).",
      },
      {
        question: "Can I add both a two-wheeler and four-wheeler in one application?",
        answer:
          "Yes, provided both classes (e.g., MCWG and LMV) are included on your valid Learner's Licence. Driving test fees apply per class of vehicle.",
      },
      {
        question: "How does User Store help with my new DL application?",
        answer:
          "User Store prepares your Sarathi DL application, assists with online fee payment and test slot scheduling, and organizes your checklist before your DTO visit.",
      },
    ],
    relatedServiceSlugs: [
      "learners-licence",
      "driving-licence-renewal",
      "duplicate-driving-licence",
    ],
    searchKeywords:
      "dl new driving licence permanent driving license slot booking test mcwg lmv sarathi parivahan",
    verificationStatus: "verified",
    sourceReferences: [
      "https://sarathi.parivahan.gov.in/",
      "https://parivahan.gov.in/",
      "Motor Vehicles Act 1988 (Sections 4, 9 & 14) & CMVR 1989 Rule 32",
    ],
    lastVerifiedDate: "2026-12-12",
    is_active: true,
  },
  {
    id: 203,
    slug: "driving-licence-renewal",
    name: "Driving Licence Renewal",
    shortTitle: "DL Renewal",
    categoryCode: "rto",
    categoryName: "Driving Licence & RTO",
    subCategory: "driving_licence",
    subCategoryLabel: "Driving Licence",
    iconKey: "renewal",
    description:
      "Assisted Sarathi DL renewal filing, Form 1/1A preparation, and fee calculation for expiring or recently expired private and commercial Driving Licences.",
    purpose:
      "Extends the legal validity of your existing Driving Licence so you can continue driving legally without penalty or licence cancellation.",
    eligibility: [
      "Existing Driving Licence holder eligible to apply up to 1 year prior to expiry or after the expiry date.",
      "Under Section 15 of the MV Act, applications made more than 1 year after expiry attract statutory delay penalties; if expired for more than 5 years, a fresh driving competence test is required.",
      "Applicants aged 40 years or above, or holding a transport/commercial DL, must submit a valid Medical Certificate (Form 1A).",
    ],
    eligibilityNote:
      "Renewal validity periods follow Section 14 of the Motor Vehicles Act based on the applicant's age and vehicle category (transport vs non-transport).",
    requiredDocuments: [
      "Existing Driving Licence number and copy/card",
      "Passport-size photograph and scanned signature",
      "Identity and address proof (Aadhaar Card, Voter ID, or Passport)",
      "Self-declaration of physical fitness (Form 1) for non-transport applicants under 40 years",
      "Medical Certificate (Form 1A) signed by a registered medical practitioner — mandatory for applicants aged 40+ or transport DLs",
      "Proof of address update if current address differs from the existing DL",
    ],
    documentChecklist: [
      {
        label: "Existing Driving Licence number and clear copy of front and back",
        requirement: "mandatory",
      },
      {
        label: "Passport-size photograph and scanned signature",
        requirement: "mandatory",
      },
      {
        label: "Identity & Address proof (Aadhaar Card / Voter ID / Passport)",
        requirement: "mandatory",
      },
      {
        label: "Form 1 physical fitness self-declaration (for non-transport applicants under age 40)",
        requirement: "conditional",
      },
      {
        label: "Medical Certificate Form 1A signed by a doctor (mandatory if aged 40+ or commercial/transport DL)",
        requirement: "conditional",
      },
    ],
    requiredDocumentsSummary:
      "Existing DL copy, photo, signature, ID/address proof, Form 1 or doctor-signed Form 1A (40+/transport).",
    applicationSteps: [
      "Document preparation: Confirm your DL expiry date, age-based Form 1/1A requirement, and check if your DL record is synced on Sarathi (backlog update if old book DL).",
      "Online application submission: Submit the Renewal of DL service on Sarathi Parivahan via Aadhaar e-KYC or document upload.",
      "Government fee payment: Pay the standard renewal fee, Smart Card fee, and any late penalty (if expired beyond 1 year) on the portal.",
      "DTO verification / visit (if prompted): Faceless renewal applies where eligible; otherwise book a verification visit at the Assam DTO with original documents.",
      "Status tracking & issuance: Track DTO approval on Sarathi using your Application Number and receive your renewed Smart Card / digital DL.",
    ],
    charges: {
      governmentFee:
        "Under CMVR Rule 32: ₹200 renewal fee + ₹200 Form 7 Smart Card fee (+ ₹300 + ₹1,000 per delayed year if applied more than 1 year after expiry) plus state portal/postal charges. Confirm exact portal calculation on Sarathi.",
      storeAssistanceCharge: STORE_PRICING_FALLBACK,
      notes:
        "Older pre-digitization DLs may require a DTO backlog entry before renewal can be submitted online.",
    },
    processingTime:
      "Typically 7 to 21 working days after complete document submission and Assam DTO verification.",
    processingNote:
      "Medical Form 1A verification or backlog digitization may add processing time at the DTO.",
    officialPortal: {
      label: "Sarathi Parivahan Official Portal",
      url: "https://sarathi.parivahan.gov.in/",
      authority: "Ministry of Road Transport & Highways (MoRTH)",
    },
    secondaryPortal: {
      label: "Transport Department, Assam",
      url: "https://transport.assam.gov.in/",
      authority: "Government of Assam",
    },
    faqs: [
      {
        question: "How early can I apply for Driving Licence renewal?",
        answer:
          "You can apply for renewal on Sarathi up to 1 year before the expiry date of your Driving Licence.",
      },
      {
        question: "Is Medical Certificate Form 1A required for everyone?",
        answer:
          "Form 1A signed by a registered medical practitioner is mandatory if you are 40 years of age or older, or if you are renewing a transport/commercial Driving Licence. Younger non-transport applicants submit self-declaration Form 1.",
      },
      {
        question: "Will I have to take a driving test again for DL renewal?",
        answer:
          "No driving test is needed for standard renewals made before expiry or within 5 years of expiry. However, if your DL has remained expired for more than 5 years, a fresh driving test is required under Section 15 of the MV Act.",
      },
      {
        question: "What are the late fees if my licence expired more than a year ago?",
        answer:
          "Under CMVR Rule 32, delayed renewal beyond 1 year after expiry carries an additional statutory fee of ₹300 plus ₹1,000 per year (or part thereof) of delay.",
      },
      {
        question: "How does User Store help with DL renewal?",
        answer:
          "User Store checks your Sarathi record, guides you on Form 1A requirements, uploads compliant documents, and helps generate your acknowledgement receipt.",
      },
    ],
    relatedServiceSlugs: [
      "new-driving-licence",
      "duplicate-driving-licence",
      "dl-address-change",
    ],
    searchKeywords:
      "dl renewal driving licence renewal license expire expired form 1a medical sarathi",
    verificationStatus: "verified",
    sourceReferences: [
      "https://sarathi.parivahan.gov.in/",
      "https://parivahan.gov.in/",
      "Motor Vehicles Act 1988 (Sections 14 & 15) & CMVR 1989 Rule 32",
    ],
    lastVerifiedDate: "2026-12-12",
    is_active: true,
  },
  {
    id: 204,
    slug: "duplicate-driving-licence",
    name: "Duplicate Driving Licence",
    shortTitle: "Duplicate DL",
    categoryCode: "rto",
    categoryName: "Driving Licence & RTO",
    subCategory: "driving_licence",
    subCategoryLabel: "Driving Licence",
    iconKey: "duplicate_dl",
    description:
      "End-to-end Sarathi application support and document checklist guidance for re-issuing a lost, stolen, torn, or damaged Driving Licence.",
    purpose:
      "Re-issues an official replacement Driving Licence bearing your original validity and vehicle classes when your original card is lost or unreadable.",
    eligibility: [
      "Must hold an active, valid Driving Licence recorded in the Sarathi / issuing DTO database.",
      "Eligible in cases of loss, theft, complete damage, tearing, or defacement of the original DL.",
      "Police FIR or lost article report is required when applying due to loss or theft.",
    ],
    eligibilityNote:
      "If the original DL is already expired or close to expiry, renewal may need to be applied alongside or separately as per Sarathi portal rules.",
    requiredDocuments: [
      "Existing Driving Licence number and date of birth",
      "Identity and address proof (Aadhaar Card, Voter ID, or Passport)",
      "Recent passport-size photograph and scanned signature",
      "Copy of Police FIR / Lost Document Report (GD entry) — mandatory if the DL was lost or stolen",
      "Torn or mutilated original Smart Card — required to be surrendered if damaged",
      "Self-declaration or affidavit for lost DL if requested by the concerned Assam DTO",
    ],
    documentChecklist: [
      {
        label: "Existing Driving Licence number and applicant Date of Birth",
        requirement: "mandatory",
      },
      {
        label: "Identity & Address proof (Aadhaar Card, Voter ID, or Passport)",
        requirement: "mandatory",
      },
      {
        label: "Passport-size photograph and scanned signature",
        requirement: "mandatory",
      },
      {
        label: "Copy of Police FIR / Lost Article / General Diary Report (mandatory if DL is lost or stolen)",
        requirement: "conditional",
      },
      {
        label: "Damaged or defaced original Driving Licence card (required if applying due to damage)",
        requirement: "conditional",
      },
      {
        label: "Notarized affidavit / self-declaration if requested by the local Assam DTO",
        requirement: "conditional",
      },
    ],
    requiredDocumentsSummary:
      "DL number, ID/address proof, photo/signature, plus Police FIR (if lost) or damaged card.",
    applicationSteps: [
      "Document preparation: File a Police FIR/lost report (if lost/stolen) or keep your damaged DL ready, along with ID proof and DL number.",
      "Online application submission: Apply for 'Issue of Duplicate DL' on Sarathi Parivahan and upload supporting proofs.",
      "Government fee payment: Pay the CMVR Rule 32 duplicate DL fee and Smart Card printing fee online.",
      "DTO scrutiny / visit (if required): Attend Assam DTO verification with original FIR/damaged card if the application is not processed facelessly.",
      "Status tracking & issuance: Track approval on Sarathi and collect/receive the replacement Smart Card DL.",
    ],
    charges: {
      governmentFee:
        "Under CMVR Rule 32: ₹200 Duplicate DL fee + ₹200 Form 7 Smart Card fee, plus applicable state portal/postal dispatch fees. Confirm exact payable fee on Sarathi Parivahan.",
      storeAssistanceCharge: STORE_PRICING_FALLBACK,
      notes:
        "Police FIR/lost report fees or notary affidavit charges (if applicable) are separate.",
    },
    processingTime:
      "Typically 7 to 21 working days after DTO verification and Smart Card printing.",
    processingNote:
      "Once approved, your valid DL is also available immediately in DigiLocker and mParivahan.",
    officialPortal: {
      label: "Sarathi Parivahan Official Portal",
      url: "https://sarathi.parivahan.gov.in/",
      authority: "Ministry of Road Transport & Highways (MoRTH)",
    },
    secondaryPortal: {
      label: "Transport Department, Assam",
      url: "https://transport.assam.gov.in/",
      authority: "Government of Assam",
    },
    faqs: [
      {
        question: "Is a Police FIR mandatory for a Duplicate Driving Licence?",
        answer:
          "Yes, a Police FIR, General Diary entry, or official lost-document report is required if your Driving Licence was lost or stolen. If applying because the card is torn or damaged, you surrender the damaged card instead.",
      },
      {
        question: "Does a Duplicate DL change my original licence validity date?",
        answer:
          "No. A Duplicate Driving Licence retains the exact same licence number, vehicle classes, and validity period as your original licence.",
      },
      {
        question: "Do I have to retake the driving test for a Duplicate DL?",
        answer:
          "No practical driving test is required for a Duplicate Driving Licence application.",
      },
      {
        question: "What if I do not remember my lost Driving Licence number?",
        answer:
          "If you have an old photocopy, mParivahan/DigiLocker record, or insurance/RTO receipt, bring it to User Store. Otherwise, details may need to be retrieved from your issuing DTO.",
      },
    ],
    relatedServiceSlugs: [
      "driving-licence-renewal",
      "dl-address-change",
      "duplicate-rc",
    ],
    searchKeywords:
      "duplicate dl duplicate driving licence lost stolen damaged smart card fir sarathi",
    verificationStatus: "verified",
    sourceReferences: [
      "https://sarathi.parivahan.gov.in/",
      "https://parivahan.gov.in/",
      "CMVR 1989 Rule 26 & Rule 32",
    ],
    lastVerifiedDate: "2026-12-12",
    is_active: true,
  },
  {
    id: 205,
    slug: "dl-address-change",
    name: "Address Change in Driving Licence",
    shortTitle: "DL Address Change",
    categoryCode: "rto",
    categoryName: "Driving Licence & RTO",
    subCategory: "driving_licence",
    subCategoryLabel: "Driving Licence",
    iconKey: "address",
    description:
      "Sarathi Parivahan online assistance for updating your present or permanent residential address on an existing Driving Licence.",
    purpose:
      "Keeps your official Driving Licence address aligned with your current residence for valid ID verification and Smart Card postal delivery.",
    eligibility: [
      "Applicant must hold a valid, unexpired Driving Licence in the Sarathi database.",
      "Must possess an officially accepted proof of the new residential address (such as an updated Aadhaar Card, Voter ID, Passport, or recent utility bill).",
      "If shifting jurisdiction from another state/DTO, NOC/verification rules of the target Assam DTO apply as prompted by Sarathi.",
    ],
    eligibilityNote:
      "Aadhaar-authenticated address updates on Sarathi are often processed without DTO visits when the new address matches Aadhaar.",
    requiredDocuments: [
      "Existing Driving Licence number and card copy",
      "Valid new Address Proof (updated Aadhaar Card, Voter ID, Passport, or utility bill)",
      "Identity proof and passport-size photograph / scanned signature",
      "Supporting local residence or rent/allotment document — required if applying with non-Aadhaar address proof",
    ],
    documentChecklist: [
      {
        label: "Existing Driving Licence number and copy",
        requirement: "mandatory",
      },
      {
        label: "Official proof of new address (updated Aadhaar Card, Voter ID, Passport, or electricity/gas bill)",
        requirement: "mandatory",
      },
      {
        label: "Passport-size photograph and scanned signature",
        requirement: "mandatory",
      },
      {
        label: "Additional tenancy/employer proof or DTO verification if new address differs from Aadhaar",
        requirement: "conditional",
      },
    ],
    requiredDocumentsSummary:
      "Existing DL copy, updated address proof (Aadhaar/Voter ID/Passport), photo, and signature.",
    applicationSteps: [
      "Document preparation: Ensure your new address proof (ideally updated Aadhaar) is clear and accurate.",
      "Online application submission: Choose 'Change of Address in DL' on Sarathi Parivahan and enter present and/or permanent address details.",
      "Government fee payment: Pay the CMVR Rule 32 endorsement and Smart Card fee online.",
      "Verification / DTO visit (if required): Complete Aadhaar e-KYC; visit the DTO only if physical document verification is flagged.",
      "Issuance & printout: Track status on Sarathi and receive the updated Smart Card / digital DL.",
    ],
    charges: {
      governmentFee:
        "Under CMVR Rule 32: ₹200 address change endorsement fee + ₹200 Form 7 Smart Card fee (if new card is issued), plus state service/postal charges. Confirm exact payable fee on Sarathi.",
      storeAssistanceCharge: STORE_PRICING_FALLBACK,
    },
    processingTime:
      "Typically 7 to 15 working days after Aadhaar e-KYC or Assam DTO verification.",
    processingNote:
      "Inter-state DL address updates may take longer pending origin DTO record verification.",
    officialPortal: {
      label: "Sarathi Parivahan Official Portal",
      url: "https://sarathi.parivahan.gov.in/",
      authority: "Ministry of Road Transport & Highways (MoRTH)",
    },
    secondaryPortal: {
      label: "Transport Department, Assam",
      url: "https://transport.assam.gov.in/",
      authority: "Government of Assam",
    },
    faqs: [
      {
        question: "Can I update my Driving Licence address using Aadhaar e-KYC?",
        answer:
          "Yes, if your Aadhaar already reflects your new address and has an active linked mobile number, Sarathi supports streamlined Aadhaar-based address updates.",
      },
      {
        question: "Do I receive a new Smart Card after changing my address?",
        answer:
          "Yes, when Smart Card fee is paid, an updated Smart Card DL is printed and dispatched, and your mParivahan/DigiLocker digital DL updates upon approval.",
      },
      {
        question: "Can I update both my address and renew my DL together?",
        answer:
          "Yes, Sarathi allows selecting multiple eligible DL services together when your licence is within the renewal window.",
      },
    ],
    relatedServiceSlugs: [
      "driving-licence-renewal",
      "duplicate-driving-licence",
      "new-driving-licence",
    ],
    searchKeywords:
      "dl address change change address driving licence license update correction sarathi",
    verificationStatus: "verified",
    sourceReferences: [
      "https://sarathi.parivahan.gov.in/",
      "https://parivahan.gov.in/",
      "CMVR 1989 Rule 32",
    ],
    lastVerifiedDate: "2026-12-12",
    is_active: true,
  },
  {
    id: 206,
    slug: "vehicle-ownership-transfer",
    name: "Transfer of Vehicle Ownership",
    shortTitle: "Vehicle Ownership Transfer",
    categoryCode: "rto",
    categoryName: "Driving Licence & RTO",
    subCategory: "vehicle_registration",
    subCategoryLabel: "Vehicle Registration",
    iconKey: "transfer",
    description:
      "Guided Vahan Parivahan filing, Form 29 & Form 30 preparation, and document verification for legal transfer of vehicle RC ownership between seller and buyer.",
    purpose:
      "Legally transfers vehicle registration ownership from the seller to the buyer on Vahan and updates liability, insurance, and tax records.",
    eligibility: [
      "Under Section 50 of the Motor Vehicles Act, the seller must report the transfer within 14 days and the buyer must apply for ownership transfer within 30 days (within same state) or 45 days (inter-state with NOC).",
      "Vehicle must have a valid Insurance Certificate, valid PUC certificate, cleared road tax, and zero pending e-challans or blacklist flags.",
      "If the vehicle was financed, loan closure / Form 35 Hypothecation Termination NOC from the bank is required prior to or alongside transfer.",
    ],
    eligibilityNote:
      "Ownership transfer is subject to Vahan Aadhaar authentication (where enabled) or physical verification at the Assam DTO.",
    requiredDocuments: [
      "Original Registration Certificate (RC) of the vehicle",
      "Duly filled and signed Form 29 (Notice of Transfer) and Form 30 (Application for Intimation & Transfer)",
      "Valid Vehicle Insurance Certificate and Pollution Under Control (PUC) Certificate",
      "Identity proof, Address proof, and PAN Card (or Form 60) of both Buyer and Seller",
      "Chassis and Engine number pencil imprint on Form 29/30 (where required by DTO)",
      "Financer NOC / Form 35 — required if the vehicle has an active hypothecation/loan",
      "Inter-state NOC (Form 28) — required if transferring a vehicle registered in another state",
      "Death Certificate, Form 31, and legal heir/succession proof — required only for transfer after the death of the registered owner",
    ],
    documentChecklist: [
      {
        label: "Original Registration Certificate (RC)",
        requirement: "mandatory",
      },
      {
        label: "Signed Form 29 and Form 30 (Transfer of Ownership forms)",
        requirement: "mandatory",
      },
      {
        label: "Valid Vehicle Insurance Certificate and active PUC Certificate",
        requirement: "mandatory",
      },
      {
        label: "Identity Proof, Address Proof, and PAN Card / Form 60 of both Buyer and Seller",
        requirement: "mandatory",
      },
      {
        label: "Financer NOC and Form 35 (mandatory if the vehicle is under bank loan / hypothecation)",
        requirement: "conditional",
      },
      {
        label: "Valid Form 28 NOC & road tax clearance (mandatory if transferring from another state)",
        requirement: "conditional",
      },
      {
        label: "Chassis/Engine pencil print and Death Certificate + Form 31 (if succession transfer / required by DTO)",
        requirement: "conditional",
      },
    ],
    requiredDocumentsSummary:
      "Original RC, signed Form 29 & 30, Insurance, PUC, Buyer/Seller ID & PAN; Form 35/NOC if applicable.",
    applicationSteps: [
      "Document & challan check: Clear any pending e-challans or FASTag dues and gather original RC, Form 29, Form 30, valid insurance, PUC, and buyer/seller IDs.",
      "Online Vahan submission: Submit the Transfer of Ownership application on Vahan Parivahan under the mapped Assam DTO and upload required forms.",
      "Seller/Buyer authentication & fee payment: Complete Aadhaar OTP confirmation (where enabled) and pay the CMVR Rule 81 transfer and Smart Card fees.",
      "Physical DTO verification (when required): Submit the physical signed Form 29/30 dossier and original RC at the Assam DTO counter for inspection.",
      "Status tracking & new RC issuance: Track approval on Vahan and receive the updated Smart Card RC in the buyer's name.",
    ],
    charges: {
      governmentFee:
        "Under CMVR Rule 81: Half of the prescribed registration fee for the vehicle class (e.g., motorcycle vs LMV vs transport) + ₹200 Smart Card fee + applicable Assam DTO service/postal charges. Confirm exact fee on Vahan Parivahan.",
      storeAssistanceCharge: STORE_PRICING_FALLBACK,
      notes:
        "Inter-state re-registration transfers additionally incur state road tax based on vehicle value/age as assessed by the DTO.",
    },
    processingTime:
      "Typically 15 to 30 working days depending on DTO inspection, seller/buyer Aadhaar e-KYC, and Smart Card dispatch.",
    processingNote:
      "Pending e-challans, expired insurance/PUC, or unclosed hypothecation will block Vahan processing.",
    officialPortal: {
      label: "Vahan Parivahan Official Portal",
      url: "https://vahan.parivahan.gov.in/",
      authority: "Ministry of Road Transport & Highways (MoRTH)",
    },
    secondaryPortal: {
      label: "Transport Department, Assam",
      url: "https://transport.assam.gov.in/",
      authority: "Government of Assam",
    },
    faqs: [
      {
        question: "What forms are required for transferring vehicle ownership?",
        answer:
          "Form 29 (notice of transfer) and Form 30 (application for transfer of ownership) signed by both seller and buyer are mandatory for normal sale transfers. Form 31 applies in succession cases.",
      },
      {
        question: "Can I transfer a vehicle that still has an active bank loan?",
        answer:
          "No. You must obtain a loan closure NOC and Form 35 from the financier (or financier consent for loan transfer) before completing ownership transfer.",
      },
      {
        question: "Should pending e-challans be paid before RC transfer?",
        answer:
          "Yes. Vahan blocks ownership transfer applications if there are unpaid traffic e-challans or vehicle blacklists.",
      },
      {
        question: "Does the buyer or seller need to visit the DTO?",
        answer:
          "Where paperless Aadhaar e-KYC is active on Vahan, visits may be minimized; otherwise, signed physical forms and the original RC must be submitted at the Assam DTO.",
      },
    ],
    relatedServiceSlugs: [
      "duplicate-rc",
      "vehicle-noc",
      "e-challan-assistance",
    ],
    searchKeywords:
      "vehicle transfer rc transfer ownership transfer form 29 form 30 buyer seller vahan parivahan",
    verificationStatus: "verified",
    sourceReferences: [
      "https://vahan.parivahan.gov.in/",
      "https://parivahan.gov.in/",
      "Motor Vehicles Act 1988 (Section 50) & CMVR 1989 Rule 55 & Rule 81",
    ],
    lastVerifiedDate: "2026-12-12",
    is_active: true,
  },
  {
    id: 207,
    slug: "duplicate-rc",
    name: "Duplicate Registration Certificate (RC)",
    shortTitle: "Duplicate RC",
    categoryCode: "rto",
    categoryName: "Driving Licence & RTO",
    subCategory: "vehicle_registration",
    subCategoryLabel: "Vehicle Registration",
    iconKey: "duplicate_rc",
    description:
      "Guided Form 26 application on Vahan Parivahan and document verification for obtaining a replacement RC when the original card is lost, stolen, or damaged.",
    purpose:
      "Issues a duplicate Registration Certificate (Form 23A Smart Card) so you retain valid legal proof of vehicle registration.",
    eligibility: [
      "Registered vehicle owner whose original RC is lost, stolen, torn, mutilated, or illegible.",
      "Vehicle must carry valid Insurance and a valid PUC certificate, with zero pending e-challans or blacklists on Vahan.",
      "Police FIR / Lost Report is mandatory for lost or stolen RCs; damaged RC must be surrendered if torn or illegible.",
    ],
    eligibilityNote:
      "If the vehicle is hypothecated to a bank/financier, financier intimation or NOC may be required as per Form 26 rules.",
    requiredDocuments: [
      "Vehicle Registration Number and last 5 digits of Chassis & Engine number",
      "Duly completed Application Form 26",
      "Valid Vehicle Insurance Certificate and valid PUC Certificate",
      "Owner Identity Proof and Address Proof (Aadhaar / Voter ID / PAN)",
      "Copy of Police FIR / Lost Article Report — mandatory if RC is lost or stolen",
      "Torn or mutilated original RC — required to be surrendered if damaged",
      "Financer NOC (in duplicate) — required if the vehicle is under active hypothecation/loan",
    ],
    documentChecklist: [
      {
        label: "Vehicle Registration Number and Chassis/Engine number details",
        requirement: "mandatory",
      },
      {
        label: "Duly filled Application Form 26",
        requirement: "mandatory",
      },
      {
        label: "Valid Vehicle Insurance Certificate and active PUC Certificate",
        requirement: "mandatory",
      },
      {
        label: "Registered owner Identity & Address proof",
        requirement: "mandatory",
      },
      {
        label: "Police FIR / Lost Report copy (mandatory if the original RC was lost or stolen)",
        requirement: "conditional",
      },
      {
        label: "Torn/damaged original RC card (mandatory if applying due to mutilation/damage)",
        requirement: "conditional",
      },
      {
        label: "Financer NOC / endorsement (mandatory if vehicle is under active loan/hypothecation)",
        requirement: "conditional",
      },
    ],
    requiredDocumentsSummary:
      "Form 26, Insurance, PUC, owner ID/address proof, plus FIR (if lost) or damaged RC.",
    applicationSteps: [
      "Document preparation: File a Police FIR/lost report (if lost) or keep the damaged RC ready, verify insurance/PUC validity, and check e-challans.",
      "Online Vahan submission: Apply for 'Issue of Duplicate RC' (Form 26) on Vahan Parivahan under the Assam DTO where the vehicle is registered.",
      "Government fee payment: Pay the CMVR Rule 81 duplicate RC fee and Smart Card fee online.",
      "DTO verification (if applicable): Submit physical Form 26, FIR copy / damaged RC, and chassis pencil print if required by the Assam DTO.",
      "Status tracking & issuance: Track approval on Vahan and collect/receive the duplicate Smart Card RC.",
    ],
    charges: {
      governmentFee:
        "Under CMVR Rule 81: Half of the regular registration fee for the vehicle class + ₹200 Smart Card (Form 23A) fee + applicable state portal/postal charges. Confirm exact fee on Vahan Parivahan.",
      storeAssistanceCharge: STORE_PRICING_FALLBACK,
    },
    processingTime:
      "Typically 7 to 21 working days depending on Assam DTO verification and Smart Card printing.",
    processingNote:
      "Once approved, your RC is also accessible digitally in mParivahan and DigiLocker (valid under CMVR Rule 139).",
    officialPortal: {
      label: "Vahan Parivahan Official Portal",
      url: "https://vahan.parivahan.gov.in/",
      authority: "Ministry of Road Transport & Highways (MoRTH)",
    },
    secondaryPortal: {
      label: "Transport Department, Assam",
      url: "https://transport.assam.gov.in/",
      authority: "Government of Assam",
    },
    faqs: [
      {
        question: "Do I need an FIR before applying for a Duplicate RC?",
        answer:
          "Yes, if your original RC is lost or stolen, a Police FIR or official lost article report is mandatory for Form 26 submission.",
      },
      {
        question: "What if my vehicle is still under a bank loan?",
        answer:
          "Under Form 26 guidelines, you must obtain a No Objection Certificate or acknowledgement from the financier if the vehicle is under active hypothecation.",
      },
      {
        question: "Can I drive while waiting for my Duplicate Smart Card RC?",
        answer:
          "You should carry the Vahan payment/application receipt and your digital RC in DigiLocker or mParivahan once approved, along with valid insurance and PUC.",
      },
    ],
    relatedServiceSlugs: [
      "vehicle-ownership-transfer",
      "vehicle-noc",
      "vehicle-rc-information",
    ],
    searchKeywords:
      "duplicate rc registration certificate smart card lost rc form 26 fir vahan parivahan",
    verificationStatus: "verified",
    sourceReferences: [
      "https://vahan.parivahan.gov.in/",
      "https://parivahan.gov.in/",
      "CMVR 1989 Rule 53 (Form 26) & Rule 81",
    ],
    lastVerifiedDate: "2026-12-12",
    is_active: true,
  },
  {
    id: 208,
    slug: "vehicle-noc",
    name: "No Objection Certificate (NOC)",
    shortTitle: "Vehicle NOC",
    categoryCode: "rto",
    categoryName: "Driving Licence & RTO",
    subCategory: "vehicle_registration",
    subCategoryLabel: "Vehicle Registration",
    iconKey: "noc",
    description:
      "Vahan Form 28 application guidance, tax/challan clearance check, and Assam DTO checklist support for obtaining an inter-state or inter-RTO Vehicle NOC.",
    purpose:
      "Provides official clearance from the current registering RTO/DTO confirming no pending tax, theft record, or challan dues so the vehicle can be re-registered in another state or jurisdiction.",
    eligibility: [
      "Registered vehicle owner shifting a vehicle permanently to another state or different RTO jurisdiction under Section 48 of the Motor Vehicles Act.",
      "Vehicle must have zero pending e-challans, zero FASTag/portal blacklists, and full up-to-date state road tax clearance.",
      "Any active bank loan/hypothecation must either be terminated (Form 35) or accompanied by the financer's written NOC.",
    ],
    eligibilityNote:
      "Delay in submitting an issued NOC at the destination RTO attracts compounding monthly late fees under CMVR Rule 81.",
    requiredDocuments: [
      "Original Registration Certificate (RC)",
      "Duly completed Application Form 28 (with chassis number pencil print)",
      "Valid Vehicle Insurance Certificate and valid PUC Certificate",
      "Registered owner Identity Proof and Address Proof",
      "Up-to-date Road Tax clearance receipt",
      "Financer NOC / Form 35 — required if the vehicle is under active hypothecation/loan",
      "NCRB / Police clearance verification — where requested by the issuing or destination DTO",
    ],
    documentChecklist: [
      {
        label: "Original Registration Certificate (RC)",
        requirement: "mandatory",
      },
      {
        label: "Application Form 28 with clear Chassis & Engine pencil imprint",
        requirement: "mandatory",
      },
      {
        label: "Valid Vehicle Insurance Certificate and active PUC Certificate",
        requirement: "mandatory",
      },
      {
        label: "Owner Identity & Address proof and latest Road Tax payment receipt",
        requirement: "mandatory",
      },
      {
        label: "Financer NOC / Form 35 (mandatory if vehicle has an active loan/hypothecation)",
        requirement: "conditional",
      },
      {
        label: "NCRB / Police non-involvement verification (where required by the Assam DTO)",
        requirement: "conditional",
      },
    ],
    requiredDocumentsSummary:
      "Original RC, Form 28 with chassis print, Insurance, PUC, tax receipt; financer NOC if loaned.",
    applicationSteps: [
      "Pre-clearance check: Verify zero unpaid e-challans, valid insurance/PUC, tax clearance, and loan/hypothecation status.",
      "Online Vahan submission: Submit the NOC application (Form 28) on Vahan Parivahan selecting the destination state and RTO code.",
      "Government fee payment: Pay the prescribed NOC application/service fee online and print the receipt.",
      "In-person DTO submission: Visit the Assam DTO where the vehicle is registered with original RC, Form 28 (with chassis imprint), and verification documents.",
      "Issuance & inter-state re-registration: Collect the issued Form 28 NOC / digital Part-III clearance and submit it at the destination state RTO promptly.",
    ],
    charges: {
      governmentFee:
        "Nominal statutory NOC fee / state portal service charges as calculated on Vahan (often ~₹100–₹300 depending on state rules). Note: Delayed submission of an NOC beyond allowed periods attracts Rule 81 penalties (₹300/month for motorcycles, ₹500/month for other classes). Confirm exact fee on Vahan.",
      storeAssistanceCharge: STORE_PRICING_FALLBACK,
    },
    processingTime:
      "Typically 7 to 21 working days subject to Assam DTO clearance, tax check, and police/NCRB verification.",
    processingNote:
      "Destination RTO re-registration and new state road tax assessment are separate processes after NOC issuance.",
    officialPortal: {
      label: "Vahan Parivahan Official Portal",
      url: "https://vahan.parivahan.gov.in/",
      authority: "Ministry of Road Transport & Highways (MoRTH)",
    },
    secondaryPortal: {
      label: "Transport Department, Assam",
      url: "https://transport.assam.gov.in/",
      authority: "Government of Assam",
    },
    faqs: [
      {
        question: "When is a Vehicle NOC required?",
        answer:
          "A Form 28 NOC is required when permanently relocating or selling a vehicle for registration in another state (or outside your original RTO jurisdiction where applicable).",
      },
      {
        question: "Can I get a Vehicle NOC if an e-challan or road tax is unpaid?",
        answer:
          "No. All pending traffic e-challans, toll blacklists, and Assam state road tax dues must be cleared before a DTO approves an NOC.",
      },
      {
        question: "Is visiting the Assam DTO required for Vehicle NOC?",
        answer:
          "Yes, physical submission of the Form 28 application with chassis pencil print and original RC verification at the registering DTO is typically required.",
      },
    ],
    relatedServiceSlugs: [
      "vehicle-ownership-transfer",
      "duplicate-rc",
      "e-challan-assistance",
    ],
    searchKeywords:
      "noc no objection certificate form 28 interstate vehicle transfer rto clearance vahan",
    verificationStatus: "verified",
    sourceReferences: [
      "https://vahan.parivahan.gov.in/",
      "https://parivahan.gov.in/",
      "Motor Vehicles Act 1988 (Section 48) & CMVR 1989 Rule 58 & Rule 81",
    ],
    lastVerifiedDate: "2026-12-12",
    is_active: true,
  },
  {
    id: 209,
    slug: "e-challan-assistance",
    name: "E-Challan Status & Payment Assistance",
    shortTitle: "E-Challan Help",
    categoryCode: "rto",
    categoryName: "Driving Licence & RTO",
    subCategory: "other_rto",
    subCategoryLabel: "Other RTO Services",
    iconKey: "echallan",
    description:
      "Official portal lookup, notice verification, and online traffic fine settlement guidance on the MoRTH E-Challan portal.",
    purpose:
      "Helps vehicle owners check pending traffic violations, verify challan status (pending vs sent to Virtual Court), and clear fines that otherwise block Vahan/Sarathi RTO services.",
    eligibility: [
      "Any vehicle owner or Driving Licence holder checking or settling an electronic traffic challan issued by Traffic Police or Transport Enforcement.",
      "Online settlement on echallan.parivahan.gov.in applies to compoundable notices still open on the Parivahan portal; notices transferred to Virtual Court must be settled on the Virtual Court portal or court date.",
    ],
    eligibilityNote:
      "Never share banking passwords, card PINs, or payment OTPs; pay directly through the official verified MoRTH E-Challan payment gateway.",
    requiredDocuments: [
      "Vehicle Registration Number or Driving Licence Number or Challan Number",
      "Last 5 digits of the vehicle's Chassis Number or Engine Number (required for portal lookup)",
      "Active mobile number to receive official E-Challan OTP verification",
      "SMS challan notice or physical challan slip — helpful if looking up a specific notice number",
    ],
    documentChecklist: [
      {
        label: "Vehicle Registration Number or Driving Licence Number",
        requirement: "mandatory",
      },
      {
        label: "Last 5 digits of Chassis Number or Engine Number for Parivahan verification",
        requirement: "mandatory",
      },
      {
        label: "Mobile phone with access to OTP verification",
        requirement: "mandatory",
      },
      {
        label: "Challan Notice Number / SMS screenshot (helpful if checking a specific notice)",
        requirement: "conditional",
      },
    ],
    requiredDocumentsSummary:
      "Vehicle/DL number, last 5 digits of chassis/engine number, mobile for OTP.",
    applicationSteps: [
      "Detail gathering: Keep your Vehicle Registration Number (or DL Number) and the last 5 digits of your chassis/engine number ready.",
      "Official status check: Look up pending challans on echallan.parivahan.gov.in and confirm notice amount, violation date, and whether it is open online or sent to Virtual Court.",
      "OTP verification & payment: Verify mobile OTP and complete the fine payment using approved UPI/NetBanking/card gateway.",
      "Receipt printout & status check: Download and print the official paid challan receipt and confirm 'Disposed' status on the portal.",
    ],
    charges: {
      governmentFee:
        "Actual statutory fine specified on the E-Challan notice (varies by traffic violation under MV Act). Confirm exact status and payable amount on echallan.parivahan.gov.in.",
      storeAssistanceCharge: STORE_PRICING_FALLBACK,
      notes:
        "Virtual Court or Lok Adalat notices must follow the court portal settlement instructions.",
    },
    processingTime:
      "Status check is immediate; online payment receipt is generated immediately upon successful transaction (Virtual Court reconciliation may take 1–3 working days).",
    processingNote:
      "Wait for status to show 'Disposed' on E-Challan before submitting RC transfer, Fitness, or NOC applications on Vahan.",
    officialPortal: {
      label: "Parivahan E-Challan Official Portal",
      url: "https://echallan.parivahan.gov.in/",
      authority: "Ministry of Road Transport & Highways (MoRTH)",
    },
    secondaryPortal: {
      label: "Parivahan Sewa Home",
      url: "https://parivahan.gov.in/",
      authority: "Government of India",
    },
    faqs: [
      {
        question: "Why do I need the last 5 digits of my chassis or engine number?",
        answer:
          "The official E-Challan portal requires the last 5 characters of the chassis or engine number alongside the vehicle number to protect vehicle owner privacy.",
      },
      {
        question: "Can unpaid e-challans block my RC transfer or NOC?",
        answer:
          "Yes. Pending e-challans on Parivahan regularly block Vahan services such as Transfer of Ownership, Duplicate RC, Fitness, and NOC until settled.",
      },
      {
        question: "What if my challan shows 'Sent to Court' or 'Virtual Court'?",
        answer:
          "Once a challan moves to Virtual Court, payment is handled through the official Virtual Court / Lok Adalat system rather than the standard E-Challan gateway.",
      },
    ],
    relatedServiceSlugs: [
      "vehicle-ownership-transfer",
      "vehicle-noc",
      "vehicle-rc-information",
    ],
    searchKeywords:
      "echallan e-challan traffic fine challan payment status notice virtual court parivahan",
    verificationStatus: "verified",
    sourceReferences: [
      "https://echallan.parivahan.gov.in/",
      "https://parivahan.gov.in/",
    ],
    lastVerifiedDate: "2026-12-12",
    is_active: true,
  },
  {
    id: 210,
    slug: "vehicle-rc-information",
    name: "Vehicle & RC Information / Application Status Assistance",
    shortTitle: "RC & Status Check",
    categoryCode: "rto",
    categoryName: "Driving Licence & RTO",
    subCategory: "other_rto",
    subCategoryLabel: "Other RTO Services",
    iconKey: "vehicle_info",
    description:
      "Official Parivahan lookup assistance to check Registration Certificate (RC) details, fitness/insurance/PUC validity, and track pending Sarathi or Vahan applications.",
    purpose:
      "Gives vehicle owners and licence applicants a clear status report on RC validity dates, pending DTO approvals, and printable Parivahan acknowledgements.",
    eligibility: [
      "Vehicle owners verifying their own RC registration status, fitness, insurance, PUC, or road tax validity dates on Vahan / mParivahan.",
      "Applicants with a Sarathi or Vahan Application Number checking pending verification, dispatch, or Smart Card tracking status.",
    ],
    eligibilityNote:
      "Full personal/owner records on Parivahan may require registered mobile OTP or chassis/engine last-5-digit authentication.",
    requiredDocuments: [
      "Vehicle Registration Number or Sarathi/Vahan Application Number",
      "Applicant Date of Birth (for Sarathi LL/DL tracking) or last 5 digits of Chassis/Engine Number (for Vahan RC lookup)",
      "Registered mobile number — required if Parivahan prompts OTP verification for status or receipt download",
    ],
    documentChecklist: [
      {
        label: "Vehicle Registration Number or Sarathi/Vahan Application Number",
        requirement: "mandatory",
      },
      {
        label: "Date of Birth (for LL/DL status) or last 5 digits of Chassis/Engine Number (for RC details)",
        requirement: "mandatory",
      },
      {
        label: "Registered mobile phone for OTP verification (if prompted by Parivahan)",
        requirement: "conditional",
      },
    ],
    requiredDocumentsSummary:
      "Vehicle/Application number, DOB or chassis/engine digits, and mobile OTP if prompted.",
    applicationSteps: [
      "Reference preparation: Bring your Sarathi/Vahan Application Number or Vehicle Registration Number and supporting verification details.",
      "Official portal check: Look up live status on Sarathi Parivahan (for LL/DL) or Vahan Parivahan (for RC/vehicle services).",
      "Detail verification: Review pending actions (e.g., pending DTO approval, document re-upload, biometric visit, or India Post dispatch number).",
      "Receipt & report printout: Print your updated application status sheet or official payment acknowledgement receipt.",
    ],
    charges: {
      governmentFee:
        "₹0 government fee to check application status or basic RC validity on official Parivahan portals.",
      storeAssistanceCharge: STORE_PRICING_FALLBACK,
    },
    processingTime:
      "Immediate live lookup on official Sarathi and Vahan portals (subject to government portal uptime).",
    processingNote:
      "Physical Smart Card dispatch tracking depends on India Post / Assam DTO dispatch updates.",
    officialPortal: {
      label: "Parivahan Sewa Official Portal",
      url: "https://parivahan.gov.in/",
      authority: "Ministry of Road Transport & Highways (MoRTH)",
    },
    secondaryPortal: {
      label: "Sarathi Parivahan Status Portal",
      url: "https://sarathi.parivahan.gov.in/",
      authority: "MoRTH (LL & DL Tracking)",
    },
    faqs: [
      {
        question: "Can I check both Driving Licence and RC application status?",
        answer:
          "Yes. Driving Licence and Learner's Licence applications are tracked on Sarathi Parivahan, while RC, transfer, duplicate RC, and NOC applications are tracked on Vahan Parivahan.",
      },
      {
        question: "What details are needed to check my Sarathi application status?",
        answer:
          "You need your Sarathi Application Number and the applicant's Date of Birth.",
      },
      {
        question: "How can I check if my vehicle insurance or PUC expiry is updated?",
        answer:
          "Your registered insurance and PUC validity dates can be verified via Vahan Citizen Services or the official mParivahan app.",
      },
    ],
    relatedServiceSlugs: [
      "new-driving-licence",
      "vehicle-ownership-transfer",
      "e-challan-assistance",
    ],
    searchKeywords:
      "rc check rc details vehicle information application status tracking sarathi vahan parivahan status",
    verificationStatus: "verified",
    sourceReferences: [
      "https://parivahan.gov.in/",
      "https://sarathi.parivahan.gov.in/",
      "https://vahan.parivahan.gov.in/",
    ],
    lastVerifiedDate: "2026-12-12",
    is_active: true,
  },
];

// Remaining proposed catalogue items preserved as unpublished drafts until User Store confirms service availability.
export const proposedRtoCatalogEntries: RtoServiceDetail[] = [
  {
    id: 921,
    slug: "learners-licence-test-assistance",
    name: "Learner's Licence Test Assistance",
    shortTitle: "LL Test Assistance",
    categoryCode: "rto",
    categoryName: "Driving Licence & RTO",
    subCategory: "learners_licence",
    subCategoryLabel: "Learner's Licence",
    iconKey: "learners",
    description: "Proposed service entry for Learner's Licence test slot booking and preparation guidance.",
    purpose: "Assists with online road-safety tutorial orientation and LL screening test slot scheduling.",
    eligibility: ["Applicants holding a submitted Sarathi Form 2 LL application."],
    eligibilityNote: "Proposed catalogue entry — pending User Store confirmation before public publication.",
    requiredDocuments: ["Sarathi LL Application Number", "Registered mobile for OTP"],
    documentChecklist: [
      { label: "Sarathi LL Application Number", requirement: "mandatory" },
      { label: "Registered mobile for OTP", requirement: "mandatory" },
    ],
    requiredDocumentsSummary: "Sarathi LL Application Number and registered mobile.",
    applicationSteps: ["Check LL application number", "Complete tutorial & slot/test on Sarathi"],
    charges: { governmentFee: "₹50 LL test/repeat test fee under CMVR Rule 32.", storeAssistanceCharge: STORE_PRICING_FALLBACK },
    processingTime: "Test result generated immediately upon completion.",
    processingNote: "Subject to Sarathi Parivahan rules.",
    officialPortal: { label: "Sarathi Parivahan", url: "https://sarathi.parivahan.gov.in/", authority: "MoRTH" },
    faqs: [],
    relatedServiceSlugs: ["learners-licence"],
    searchKeywords: "ll test tutorial slot",
    verificationStatus: "pending_client_confirmation",
    sourceReferences: ["https://sarathi.parivahan.gov.in/"],
    lastVerifiedDate: "2026-12-12",
    is_active: false,
  },
  {
    id: 922,
    slug: "learners-licence-status",
    name: "Learner's Licence Application Status",
    shortTitle: "LL Status",
    categoryCode: "rto",
    categoryName: "Driving Licence & RTO",
    subCategory: "learners_licence",
    subCategoryLabel: "Learner's Licence",
    iconKey: "learners",
    description: "Proposed service entry for dedicated Learner's Licence status lookup.",
    purpose: "Tracks Sarathi LL approval and verification progress.",
    eligibility: ["Applicants with a valid Sarathi LL Application Number."],
    eligibilityNote: "Proposed catalogue entry — pending User Store confirmation before public publication.",
    requiredDocuments: ["Sarathi Application Number", "Date of Birth"],
    documentChecklist: [
      { label: "Sarathi Application Number", requirement: "mandatory" },
      { label: "Applicant Date of Birth", requirement: "mandatory" },
    ],
    requiredDocumentsSummary: "Application Number and Date of Birth.",
    applicationSteps: ["Enter Application Number & DOB on Sarathi", "Print status summary"],
    charges: { governmentFee: "₹0 official portal fee.", storeAssistanceCharge: STORE_PRICING_FALLBACK },
    processingTime: "Immediate lookup.",
    processingNote: "Covered under Vehicle & RC Information / Application Status Assistance.",
    officialPortal: { label: "Sarathi Parivahan", url: "https://sarathi.parivahan.gov.in/", authority: "MoRTH" },
    faqs: [],
    relatedServiceSlugs: ["learners-licence", "vehicle-rc-information"],
    searchKeywords: "ll application status",
    verificationStatus: "pending_client_confirmation",
    sourceReferences: ["https://sarathi.parivahan.gov.in/"],
    lastVerifiedDate: "2026-12-12",
    is_active: false,
  },
  {
    id: 923,
    slug: "learners-licence-download",
    name: "Learner's Licence Download & Printing",
    shortTitle: "LL Download & Print",
    categoryCode: "rto",
    categoryName: "Driving Licence & RTO",
    subCategory: "learners_licence",
    subCategoryLabel: "Learner's Licence",
    iconKey: "learners",
    description: "Proposed service entry for downloading and printing approved Learner's Licence PDF.",
    purpose: "Downloads and prints Form 3 Learner's Licence once approved on Sarathi.",
    eligibility: ["Approved Learner's Licence holders."],
    eligibilityNote: "Proposed catalogue entry — pending User Store confirmation before public publication.",
    requiredDocuments: ["Application Number or LL Number", "Date of Birth & Mobile OTP"],
    documentChecklist: [
      { label: "Application Number or LL Number", requirement: "mandatory" },
      { label: "Date of Birth & Mobile OTP", requirement: "mandatory" },
    ],
    requiredDocumentsSummary: "LL/Application Number, DOB, and OTP.",
    applicationSteps: ["Verify OTP on Sarathi Print Form 3", "Download and print LL PDF"],
    charges: { governmentFee: "₹0 official download fee.", storeAssistanceCharge: STORE_PRICING_FALLBACK },
    processingTime: "Immediate after approval.",
    processingNote: "Subject to Sarathi availability.",
    officialPortal: { label: "Sarathi Parivahan", url: "https://sarathi.parivahan.gov.in/", authority: "MoRTH" },
    faqs: [],
    relatedServiceSlugs: ["learners-licence"],
    searchKeywords: "ll download print form 3",
    verificationStatus: "pending_client_confirmation",
    sourceReferences: ["https://sarathi.parivahan.gov.in/"],
    lastVerifiedDate: "2026-12-12",
    is_active: false,
  },
  {
    id: 924,
    slug: "dl-personal-details-correction",
    name: "Correction of Personal Details in Driving Licence",
    shortTitle: "DL Name/Details Correction",
    categoryCode: "rto",
    categoryName: "Driving Licence & RTO",
    subCategory: "driving_licence",
    subCategoryLabel: "Driving Licence",
    iconKey: "driving_licence",
    description: "Proposed service entry for name, date of birth, or biometric correction in Driving Licence.",
    purpose: "Updates personal particulars on Sarathi DL records with official supporting proofs.",
    eligibility: ["Valid DL holders with documentary proof of correct name or date of birth."],
    eligibilityNote: "Proposed catalogue entry — pending User Store confirmation before public publication.",
    requiredDocuments: ["Existing DL", "Birth/HSLC/Gazette/Aadhaar correction proof"],
    documentChecklist: [
      { label: "Existing Driving Licence", requirement: "mandatory" },
      { label: "Supporting identity/age/gazette correction proof", requirement: "mandatory" },
    ],
    requiredDocumentsSummary: "Existing DL and official correction documents.",
    applicationSteps: ["Prepare correction documents", "Apply Change of Name/Details on Sarathi"],
    charges: { governmentFee: "CMVR Rule 32 endorsement + ₹200 Smart Card fee (confirm on Sarathi).", storeAssistanceCharge: STORE_PRICING_FALLBACK },
    processingTime: "Subject to Assam DTO approval.",
    processingNote: "Often requires physical DTO verification.",
    officialPortal: { label: "Sarathi Parivahan", url: "https://sarathi.parivahan.gov.in/", authority: "MoRTH" },
    faqs: [],
    relatedServiceSlugs: ["dl-address-change"],
    searchKeywords: "dl name correction details update",
    verificationStatus: "pending_client_confirmation",
    sourceReferences: ["https://sarathi.parivahan.gov.in/"],
    lastVerifiedDate: "2026-12-12",
    is_active: false,
  },
  {
    id: 925,
    slug: "dl-add-vehicle-class",
    name: "Addition of Vehicle Class to Driving Licence",
    shortTitle: "Add Vehicle Class (AEDL)",
    categoryCode: "rto",
    categoryName: "Driving Licence & RTO",
    subCategory: "driving_licence",
    subCategoryLabel: "Driving Licence",
    iconKey: "driving_licence",
    description: "Proposed service entry for adding a new vehicle category (AEDL) to an existing Driving Licence.",
    purpose: "Endorses an additional vehicle class (such as LMV or Transport) onto an existing DL.",
    eligibility: ["Existing DL holder holding a valid LL (30+ days) for the additional vehicle class."],
    eligibilityNote: "Proposed catalogue entry — pending User Store confirmation before public publication.",
    requiredDocuments: ["Existing DL", "Valid LL for new vehicle class", "Form 1A if transport/40+"],
    documentChecklist: [
      { label: "Existing Driving Licence", requirement: "mandatory" },
      { label: "Valid Learner's Licence for additional class (30+ days)", requirement: "mandatory" },
      { label: "Form 1A medical certificate if transport or 40+", requirement: "conditional" },
    ],
    requiredDocumentsSummary: "Existing DL, valid LL for added class, Form 1A if applicable.",
    applicationSteps: ["Submit AEDL on Sarathi", "Pay ₹500 Rule 32 + test fee", "Appear for DTO track test"],
    charges: { governmentFee: "CMVR Rule 32: ₹500 addition of another vehicle class + driving test & Smart Card fees (confirm on Sarathi).", storeAssistanceCharge: STORE_PRICING_FALLBACK },
    processingTime: "After passing DTO practical test.",
    processingNote: "Practical driving test required at DTO.",
    officialPortal: { label: "Sarathi Parivahan", url: "https://sarathi.parivahan.gov.in/", authority: "MoRTH" },
    faqs: [],
    relatedServiceSlugs: ["new-driving-licence"],
    searchKeywords: "aedl add class vehicle dl",
    verificationStatus: "pending_client_confirmation",
    sourceReferences: ["https://sarathi.parivahan.gov.in/", "CMVR Rule 32"],
    lastVerifiedDate: "2026-12-12",
    is_active: false,
  },
  {
    id: 926,
    slug: "dl-test-appointment",
    name: "Driving Licence Test Appointment",
    shortTitle: "DL Slot Booking",
    categoryCode: "rto",
    categoryName: "Driving Licence & RTO",
    subCategory: "driving_licence",
    subCategoryLabel: "Driving Licence",
    iconKey: "driving_licence",
    description: "Proposed service entry for standalone DL driving test slot booking and rescheduling.",
    purpose: "Schedules or reschedules practical driving test dates at the Assam DTO.",
    eligibility: ["Applicants with submitted DL applications awaiting track test slot."],
    eligibilityNote: "Proposed catalogue entry — pending User Store confirmation before public publication.",
    requiredDocuments: ["Sarathi Application Number", "Date of Birth & OTP"],
    documentChecklist: [
      { label: "Sarathi DL Application Number", requirement: "mandatory" },
      { label: "Date of Birth & registered mobile", requirement: "mandatory" },
    ],
    requiredDocumentsSummary: "Application Number, DOB, and OTP.",
    applicationSteps: ["Check DTO slot availability on Sarathi", "Book and print appointment slip"],
    charges: { governmentFee: "Covered in ₹300 driving test fee (re-test fee applies for missed/failed slots).", storeAssistanceCharge: STORE_PRICING_FALLBACK },
    processingTime: "Immediate confirmation slip.",
    processingNote: "Subject to DTO slot availability.",
    officialPortal: { label: "Sarathi Parivahan", url: "https://sarathi.parivahan.gov.in/", authority: "MoRTH" },
    faqs: [],
    relatedServiceSlugs: ["new-driving-licence"],
    searchKeywords: "dl slot appointment test booking",
    verificationStatus: "pending_client_confirmation",
    sourceReferences: ["https://sarathi.parivahan.gov.in/"],
    lastVerifiedDate: "2026-12-12",
    is_active: false,
  },
  {
    id: 927,
    slug: "international-driving-permit",
    name: "International Driving Permit (IDP) Assistance",
    shortTitle: "International Driving Permit",
    categoryCode: "rto",
    categoryName: "Driving Licence & RTO",
    subCategory: "driving_licence",
    subCategoryLabel: "Driving Licence",
    iconKey: "driving_licence",
    description: "Proposed service entry for International Driving Permit (IDP) application support.",
    purpose: "Enables Indian Driving Licence holders travelling abroad to obtain an IDP (valid 1 year).",
    eligibility: ["Valid Indian DL holder with valid passport and travel/visa details."],
    eligibilityNote: "Proposed catalogue entry — pending User Store confirmation before public publication.",
    requiredDocuments: ["Valid Indian DL", "Passport & Visa/ticket copy", "Form 1A medical certificate"],
    documentChecklist: [
      { label: "Valid Indian Driving Licence", requirement: "mandatory" },
      { label: "Valid Passport and Visa / travel proof", requirement: "mandatory" },
      { label: "Form 1A Medical Certificate", requirement: "mandatory" },
    ],
    requiredDocumentsSummary: "Valid DL, Passport/Visa, and Form 1A.",
    applicationSteps: ["Submit IDP Form 4A on Sarathi", "Pay ₹1,000 Rule 32 fee", "DTO verification"],
    charges: { governmentFee: "CMVR Rule 32: ₹1,000 International Driving Permit fee (confirm on Sarathi).", storeAssistanceCharge: STORE_PRICING_FALLBACK },
    processingTime: "Typically 7 to 15 working days.",
    processingNote: "Valid for 1 year or until DL expiry, whichever is earlier.",
    officialPortal: { label: "Sarathi Parivahan", url: "https://sarathi.parivahan.gov.in/", authority: "MoRTH" },
    faqs: [],
    relatedServiceSlugs: ["new-driving-licence"],
    searchKeywords: "idp international driving permit abroad passport",
    verificationStatus: "pending_client_confirmation",
    sourceReferences: ["https://sarathi.parivahan.gov.in/", "CMVR Rule 32"],
    lastVerifiedDate: "2026-12-12",
    is_active: false,
  },
  {
    id: 928,
    slug: "dl-download-printing",
    name: "Driving Licence Download & Printing",
    shortTitle: "DL Print & Download",
    categoryCode: "rto",
    categoryName: "Driving Licence & RTO",
    subCategory: "driving_licence",
    subCategoryLabel: "Driving Licence",
    iconKey: "driving_licence",
    description: "Proposed service entry for digital DL retrieval via Sarathi / DigiLocker and card printing.",
    purpose: "Retrieves approved Driving Licence copy for official reference and printing.",
    eligibility: ["Approved DL holders with active mobile verification."],
    eligibilityNote: "Proposed catalogue entry — pending User Store confirmation before public publication.",
    requiredDocuments: ["DL Number & Date of Birth", "Registered mobile / DigiLocker login"],
    documentChecklist: [
      { label: "Driving Licence Number & Date of Birth", requirement: "mandatory" },
      { label: "Mobile / Aadhaar OTP verification", requirement: "mandatory" },
    ],
    requiredDocumentsSummary: "DL number, DOB, and OTP.",
    applicationSteps: ["Fetch approved DL record", "Format and print"],
    charges: { governmentFee: "₹0 official lookup/download fee.", storeAssistanceCharge: STORE_PRICING_FALLBACK },
    processingTime: "Immediate once issued.",
    processingNote: "Digital DL in mParivahan/DigiLocker is valid under CMVR Rule 139.",
    officialPortal: { label: "Sarathi Parivahan", url: "https://sarathi.parivahan.gov.in/", authority: "MoRTH" },
    faqs: [],
    relatedServiceSlugs: ["new-driving-licence"],
    searchKeywords: "dl print download digilocker",
    verificationStatus: "pending_client_confirmation",
    sourceReferences: ["https://sarathi.parivahan.gov.in/"],
    lastVerifiedDate: "2026-12-12",
    is_active: false,
  },
  {
    id: 929,
    slug: "new-vehicle-registration",
    name: "New Vehicle Registration Assistance",
    shortTitle: "New Vehicle Registration",
    categoryCode: "rto",
    categoryName: "Driving Licence & RTO",
    subCategory: "vehicle_registration",
    subCategoryLabel: "Vehicle Registration",
    iconKey: "rto_generic",
    description: "Proposed service entry for dealer/owner Form 20 new vehicle registration documentation check.",
    purpose: "Checks Vahan registration readiness (Form 20/21/22, insurance, tax) for new vehicles.",
    eligibility: ["New vehicle buyers (typically handled via dealer point-of-sale on Vahan)."],
    eligibilityNote: "Proposed catalogue entry — pending User Store confirmation before public publication.",
    requiredDocuments: ["Form 20, Form 21 (Sale Certificate), Form 22 (Roadworthiness)", "Insurance, Identity & Address proof"],
    documentChecklist: [
      { label: "Form 20, Form 21, and Form 22", requirement: "mandatory" },
      { label: "Insurance, ID, and Address proof", requirement: "mandatory" },
    ],
    requiredDocumentsSummary: "Form 20/21/22, Insurance, ID & Address proof.",
    applicationSteps: ["Verify dealer Vahan submission", "Confirm road tax & HSRP fitment"],
    charges: { governmentFee: "CMVR Rule 81 registration fee + state road tax + HSRP charges (confirm on Vahan).", storeAssistanceCharge: STORE_PRICING_FALLBACK },
    processingTime: "Depends on dealer & Assam DTO.",
    processingNote: "Most new vehicle registrations are processed by authorized dealerships.",
    officialPortal: { label: "Vahan Parivahan", url: "https://vahan.parivahan.gov.in/", authority: "MoRTH" },
    faqs: [],
    relatedServiceSlugs: ["vehicle-ownership-transfer"],
    searchKeywords: "new vehicle registration form 20 rc",
    verificationStatus: "pending_client_confirmation",
    sourceReferences: ["https://vahan.parivahan.gov.in/", "CMVR Rule 47 & Rule 81"],
    lastVerifiedDate: "2026-12-12",
    is_active: false,
  },
  {
    id: 930,
    slug: "rc-address-change",
    name: "Change of Address in RC",
    shortTitle: "RC Address Change",
    categoryCode: "rto",
    categoryName: "Driving Licence & RTO",
    subCategory: "vehicle_registration",
    subCategoryLabel: "Vehicle Registration",
    iconKey: "address",
    description: "Proposed service entry for updating vehicle owner address on Registration Certificate (Form 33).",
    purpose: "Updates owner residential address on Vahan and smart card RC.",
    eligibility: ["Registered vehicle owner relocating within or outside DTO jurisdiction."],
    eligibilityNote: "Proposed catalogue entry — pending User Store confirmation before public publication.",
    requiredDocuments: ["Original RC & Form 33", "New Address Proof, Insurance, PUC", "Financer NOC if under loan"],
    documentChecklist: [
      { label: "Original RC & Form 33", requirement: "mandatory" },
      { label: "New Address Proof, Insurance, and PUC", requirement: "mandatory" },
      { label: "Financer NOC if hypothecated", requirement: "conditional" },
    ],
    requiredDocumentsSummary: "Original RC, Form 33, new address proof, Insurance, PUC.",
    applicationSteps: ["Submit Form 33 on Vahan", "Pay fees and verify at DTO if required"],
    charges: { governmentFee: "CMVR Rule 81 endorsement + ₹200 Smart Card fee (confirm on Vahan).", storeAssistanceCharge: STORE_PRICING_FALLBACK },
    processingTime: "Typically 7 to 21 working days.",
    processingNote: "Subject to Assam DTO rules.",
    officialPortal: { label: "Vahan Parivahan", url: "https://vahan.parivahan.gov.in/", authority: "MoRTH" },
    faqs: [],
    relatedServiceSlugs: ["duplicate-rc", "vehicle-noc"],
    searchKeywords: "rc address change form 33",
    verificationStatus: "pending_client_confirmation",
    sourceReferences: ["https://vahan.parivahan.gov.in/", "CMVR Rule 59 & Rule 81"],
    lastVerifiedDate: "2026-12-12",
    is_active: false,
  },
  {
    id: 931,
    slug: "rc-renewal",
    name: "Vehicle Registration Renewal",
    shortTitle: "RC Renewal",
    categoryCode: "rto",
    categoryName: "Driving Licence & RTO",
    subCategory: "vehicle_registration",
    subCategoryLabel: "Vehicle Registration",
    iconKey: "renewal",
    description: "Proposed service entry for renewing Registration Certificate after 15 years (Form 25).",
    purpose: "Extends vehicle registration for eligible non-transport vehicles upon physical inspection.",
    eligibility: ["Non-transport vehicles nearing 15-year registration expiry (apply within 60 days before expiry)."],
    eligibilityNote: "Proposed catalogue entry — pending User Store confirmation before public publication.",
    requiredDocuments: ["Original RC & Form 25", "Insurance, PUC, road tax & green tax receipt"],
    documentChecklist: [
      { label: "Original RC & Form 25", requirement: "mandatory" },
      { label: "Valid Insurance, PUC & tax receipts", requirement: "mandatory" },
    ],
    requiredDocumentsSummary: "Original RC, Form 25, Insurance, PUC, tax receipts.",
    applicationSteps: ["Apply Form 25 on Vahan", "Pay renewal & green tax", "Present vehicle for DTO inspection"],
    charges: { governmentFee: "CMVR Rule 81 revised 15-year renewal fees + Green Tax + Smart Card fee (confirm on Vahan).", storeAssistanceCharge: STORE_PRICING_FALLBACK },
    processingTime: "After mandatory DTO physical vehicle inspection.",
    processingNote: "Physical vehicle inspection at DTO is mandatory.",
    officialPortal: { label: "Vahan Parivahan", url: "https://vahan.parivahan.gov.in/", authority: "MoRTH" },
    faqs: [],
    relatedServiceSlugs: ["duplicate-rc"],
    searchKeywords: "rc renewal 15 years form 25",
    verificationStatus: "pending_client_confirmation",
    sourceReferences: ["https://vahan.parivahan.gov.in/", "CMVR Rule 52 & Rule 81"],
    lastVerifiedDate: "2026-12-12",
    is_active: false,
  },
  {
    id: 932,
    slug: "hypothecation-addition",
    name: "Hypothecation Addition",
    shortTitle: "Hypothecation Addition",
    categoryCode: "rto",
    categoryName: "Driving Licence & RTO",
    subCategory: "vehicle_registration",
    subCategoryLabel: "Vehicle Registration",
    iconKey: "rto_generic",
    description: "Proposed service entry for adding hire-purchase/loan hypothecation endorsement (Form 34) on RC.",
    purpose: "Records a vehicle loan/financier agreement on the Vahan RC database.",
    eligibility: ["Vehicle owner taking vehicle finance/loan."],
    eligibilityNote: "Proposed catalogue entry — pending User Store confirmation before public publication.",
    requiredDocuments: ["Original RC & Form 34 signed by owner and financier", "Insurance, PUC & ID proof"],
    documentChecklist: [
      { label: "Original RC & jointly signed Form 34", requirement: "mandatory" },
      { label: "Valid Insurance, PUC & owner ID", requirement: "mandatory" },
    ],
    requiredDocumentsSummary: "Original RC, signed Form 34, Insurance, PUC.",
    applicationSteps: ["Submit Form 34 on Vahan", "Pay fee and verify at DTO"],
    charges: { governmentFee: "CMVR Rule 81 hypothecation endorsement + Smart Card fee (confirm on Vahan).", storeAssistanceCharge: STORE_PRICING_FALLBACK },
    processingTime: "Subject to Assam DTO approval.",
    processingNote: "Requires financier sign-off.",
    officialPortal: { label: "Vahan Parivahan", url: "https://vahan.parivahan.gov.in/", authority: "MoRTH" },
    faqs: [],
    relatedServiceSlugs: ["vehicle-ownership-transfer"],
    searchKeywords: "hypothecation addition form 34 loan rc",
    verificationStatus: "pending_client_confirmation",
    sourceReferences: ["https://vahan.parivahan.gov.in/", "CMVR Rule 60 & Rule 81"],
    lastVerifiedDate: "2026-12-12",
    is_active: false,
  },
  {
    id: 933,
    slug: "hypothecation-termination",
    name: "Hypothecation Termination",
    shortTitle: "Hypothecation Removal",
    categoryCode: "rto",
    categoryName: "Driving Licence & RTO",
    subCategory: "vehicle_registration",
    subCategoryLabel: "Vehicle Registration",
    iconKey: "rto_generic",
    description: "Proposed service entry for removing paid-off bank loan hypothecation (Form 35) from RC.",
    purpose: "Removes financier endorsement from Vahan and Smart Card RC after full loan repayment.",
    eligibility: ["Vehicle owners with full loan closure and bank-issued Form 35 & NOC."],
    eligibilityNote: "Proposed catalogue entry — pending User Store confirmation before public publication.",
    requiredDocuments: ["Original RC", "Bank NOC & jointly signed Form 35", "Insurance, PUC & owner ID"],
    documentChecklist: [
      { label: "Original RC", requirement: "mandatory" },
      { label: "Financier NOC and jointly signed Form 35", requirement: "mandatory" },
      { label: "Valid Insurance, PUC & owner ID", requirement: "mandatory" },
    ],
    requiredDocumentsSummary: "Original RC, bank NOC & Form 35, Insurance, PUC.",
    applicationSteps: ["Submit Hypothecation Termination on Vahan", "Pay Smart Card/service fees", "Submit at DTO if physical verification required"],
    charges: { governmentFee: "Standard Vahan endorsement + ₹200 Smart Card fee (confirm on Vahan).", storeAssistanceCharge: STORE_PRICING_FALLBACK },
    processingTime: "Typically 7 to 15 working days.",
    processingNote: "Many banks submit Form 35 digitally on Vahan.",
    officialPortal: { label: "Vahan Parivahan", url: "https://vahan.parivahan.gov.in/", authority: "MoRTH" },
    faqs: [],
    relatedServiceSlugs: ["vehicle-ownership-transfer", "vehicle-noc"],
    searchKeywords: "hypothecation termination form 35 hp remove bank loan noc",
    verificationStatus: "pending_client_confirmation",
    sourceReferences: ["https://vahan.parivahan.gov.in/", "CMVR Rule 61"],
    lastVerifiedDate: "2026-12-12",
    is_active: false,
  },
  {
    id: 934,
    slug: "vehicle-fitness-certificate",
    name: "Vehicle Fitness Certificate Assistance",
    shortTitle: "Fitness Certificate",
    categoryCode: "rto",
    categoryName: "Driving Licence & RTO",
    subCategory: "other_rto",
    subCategoryLabel: "Other RTO Services",
    iconKey: "rto_generic",
    description: "Proposed service entry for commercial/transport vehicle Fitness Certificate (Form 38) slot & fee assistance.",
    purpose: "Books fitness inspection slots and prepares required tax/insurance/PUC records for transport vehicles.",
    eligibility: ["Transport/commercial vehicles requiring mandatory periodic fitness certification."],
    eligibilityNote: "Proposed catalogue entry — pending User Store confirmation before public publication.",
    requiredDocuments: ["Original RC, valid Insurance & PUC", "Up-to-date Road Tax, Permit & Speed Governor/VLTD receipts where applicable"],
    documentChecklist: [
      { label: "Original RC, valid Insurance & PUC", requirement: "mandatory" },
      { label: "Road Tax & Permit/VLTD records (as applicable)", requirement: "mandatory" },
    ],
    requiredDocumentsSummary: "Original RC, Insurance, PUC, tax & permit records.",
    applicationSteps: ["Apply & pay fitness fee on Vahan", "Present vehicle at DTO/ATS inspection lane"],
    charges: { governmentFee: "CMVR Rule 81 fitness fee + inspection fee by vehicle class (confirm on Vahan).", storeAssistanceCharge: STORE_PRICING_FALLBACK },
    processingTime: "Issued after physical inspection at DTO / Automated Testing Station.",
    processingNote: "Physical vehicle inspection is mandatory.",
    officialPortal: { label: "Vahan Parivahan", url: "https://vahan.parivahan.gov.in/", authority: "MoRTH" },
    faqs: [],
    relatedServiceSlugs: ["vehicle-rc-information"],
    searchKeywords: "fitness certificate form 38 commercial transport vehicle",
    verificationStatus: "pending_client_confirmation",
    sourceReferences: ["https://vahan.parivahan.gov.in/", "CMVR Rule 62 & Rule 81"],
    lastVerifiedDate: "2026-12-12",
    is_active: false,
  },
  {
    id: 935,
    slug: "road-tax-payment",
    name: "Road Tax Payment Assistance",
    shortTitle: "Road Tax Payment",
    categoryCode: "rto",
    categoryName: "Driving Licence & RTO",
    subCategory: "other_rto",
    subCategoryLabel: "Other RTO Services",
    iconKey: "rto_generic",
    description: "Proposed service entry for quarterly/annual commercial road tax or border tax payment on Vahan.",
    purpose: "Assists transport owners in calculating and paying state motor vehicle tax online and printing receipts.",
    eligibility: ["Registered vehicle owners paying periodic Assam MV tax or inter-state border tax."],
    eligibilityNote: "Proposed catalogue entry — pending User Store confirmation before public publication.",
    requiredDocuments: ["Vehicle Registration Number & Chassis digits", "Registered mobile OTP"],
    documentChecklist: [
      { label: "Vehicle Registration Number & Chassis digits", requirement: "mandatory" },
      { label: "Mobile OTP for Vahan portal", requirement: "mandatory" },
    ],
    requiredDocumentsSummary: "Vehicle number, chassis digits, mobile OTP.",
    applicationSteps: ["Check tax dues on Vahan", "Complete online tax payment & print receipt"],
    charges: { governmentFee: "Assessed by Assam Transport Department based on vehicle category/weight/age.", storeAssistanceCharge: STORE_PRICING_FALLBACK },
    processingTime: "Receipt generated immediately.",
    processingNote: "Subject to Assam MV Taxation Act rates.",
    officialPortal: { label: "Vahan Parivahan", url: "https://vahan.parivahan.gov.in/", authority: "MoRTH / Assam Transport" },
    faqs: [],
    relatedServiceSlugs: ["vehicle-noc", "vehicle-rc-information"],
    searchKeywords: "road tax mv tax payment assam commercial",
    verificationStatus: "pending_client_confirmation",
    sourceReferences: ["https://vahan.parivahan.gov.in/", "https://transport.assam.gov.in/"],
    lastVerifiedDate: "2026-12-12",
    is_active: false,
  },
  {
    id: 936,
    slug: "rto-application-status-tracking",
    name: "RTO Application Status Tracking",
    shortTitle: "RTO Status Tracking",
    categoryCode: "rto",
    categoryName: "Driving Licence & RTO",
    subCategory: "other_rto",
    subCategoryLabel: "Other RTO Services",
    iconKey: "vehicle_info",
    description: "Proposed standalone status tracking entry (currently integrated under Vehicle & RC Information / Application Status Assistance).",
    purpose: "Tracks Sarathi and Vahan pending application status.",
    eligibility: ["Any applicant with a Sarathi or Vahan Application Number."],
    eligibilityNote: "Proposed catalogue entry — currently combined with Vehicle & RC Information / Application Status Assistance.",
    requiredDocuments: ["Application Number & Date of Birth / Vehicle Number"],
    documentChecklist: [
      { label: "Sarathi/Vahan Application Number", requirement: "mandatory" },
    ],
    requiredDocumentsSummary: "Application Number and DOB/Vehicle Number.",
    applicationSteps: ["Open Sarathi/Vahan Know Your Application Status", "Print status slip"],
    charges: { governmentFee: "₹0 official portal fee.", storeAssistanceCharge: STORE_PRICING_FALLBACK },
    processingTime: "Immediate lookup.",
    processingNote: "Covered under Vehicle & RC Information / Application Status Assistance.",
    officialPortal: { label: "Parivahan Sewa", url: "https://parivahan.gov.in/", authority: "MoRTH" },
    faqs: [],
    relatedServiceSlugs: ["vehicle-rc-information"],
    searchKeywords: "application status track rto",
    verificationStatus: "pending_client_confirmation",
    sourceReferences: ["https://parivahan.gov.in/"],
    lastVerifiedDate: "2026-12-12",
    is_active: false,
  },
];

export function getActiveRtoServices(): RtoServiceDetail[] {
  return rtoServicesList.filter((service) => service.is_active);
}

export function getRtoServiceBySlug(slug: string): RtoServiceDetail | undefined {
  const clean = slug.trim().toLowerCase();
  if (!clean) return undefined;
  return getActiveRtoServices().find(
    (service) => service.slug.toLowerCase() === clean,
  );
}

export function getRelatedRtoServices(
  service: RtoServiceDetail,
  limit = 3,
): RtoServiceDetail[] {
  const active = getActiveRtoServices();
  const bySlug = new Map(active.map((item) => [item.slug, item]));
  const picked: RtoServiceDetail[] = [];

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

export function filterRtoServices(
  subCategory: string,
  searchQuery: string,
): RtoServiceDetail[] {
  const cleanType = subCategory.trim().toLowerCase();
  const cleanQ = searchQuery
    .trim()
    .replace(/\s+/g, " ")
    .toLowerCase()
    .replace(/\blicenses?\b/g, "licence");

  const filtered = getActiveRtoServices().filter((service) => {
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
      .toLowerCase()
      .replace(/\blicenses?\b/g, "licence");
    return cleanQ.split(" ").every((token) => haystack.includes(token));
  });

  if (!cleanQ) return filtered;

  const scoreItem = (service: RtoServiceDetail): number => {
    const title = service.name.toLowerCase().replace(/\blicenses?\b/g, "licence");
    const short = service.shortTitle.toLowerCase().replace(/\blicenses?\b/g, "licence");
    if (title === cleanQ || short === cleanQ) return 100;
    if (title.startsWith(cleanQ) || short.startsWith(cleanQ)) return 85;
    if (title.includes(cleanQ) || short.includes(cleanQ)) return 75;
    if (service.searchKeywords.toLowerCase().includes(cleanQ)) return 55;
    return 25;
  };

  return filtered.sort((a, b) => scoreItem(b) - scoreItem(a));
}
