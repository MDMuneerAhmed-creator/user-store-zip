import {
  CscServiceDetail,
  ServiceVerificationStatus,
  getActiveCscServices,
} from "./csc_services.js";
import { RtoServiceDetail, getActiveRtoServices } from "./rto_services.js";
import {
  IdCardsServiceDetail,
  getActiveIdCardsServices,
} from "./id_cards_services.js";
import {
  PrintingServiceDetail,
  getActivePrintingServices,
} from "./printing_services.js";
import {
  CardPdfServiceDetail,
  getActiveCardPdfServices,
} from "./card_pdf_services.js";
import {
  BankingUtilityServiceDetail,
  getActiveBankingUtilityServices,
} from "./banking_utility_services.js";
import {
  AgricultureServiceDetail,
  getActiveAgricultureServices,
} from "./agriculture_services.js";
import {
  TrackingServiceDetail,
  getActiveTrackingServices,
  getNewTrackingServices,
} from "./tracking_services.js";
import { VERIFIED_CONTACT_INFO } from "./contact.js";

export interface ServiceCategory {
  id: number;
  code:
    | "csc"
    | "rto"
    | "banking"
    | "agriculture"
    | "tracking"
    | "cyber_cafe"
    | "xerox"
    | "cards"
    | "id_cards"
    | "printing"
    | "online";
  name: string;
  description: string;
  is_active: boolean;
}

export type ProcessingMode = "staff" | "authorized_api";

export interface Service {
  id: number;
  categoryId: number;
  category: ServiceCategory;
  slug?: string;
  detailHref?: string;
  subCategory?: string;
  name: string;
  description: string;
  indicative_fee: string;
  pricingText?: string;
  processing_mode: ProcessingMode;
  processing_mode_display: string;
  required_documents: string;
  keywords?: string;
  verificationStatus?: ServiceVerificationStatus;
  is_active: boolean;
}

export interface ProductCategory {
  id: number;
  name: string;
  slug: string;
  is_active: boolean;
}

export interface Product {
  id: number;
  categoryId: number;
  category: ProductCategory;
  name: string;
  slug: string;
  description: string;
  sku: string;
  price: string;
  stock_quantity: number;
  image_url: string | null;
  image_alt?: string;
  keywords?: string;
  is_active: boolean;
  created_at: Date;
}

export interface PromotionCampaign {
  id: number;
  kicker: string;
  title: string;
  description: string;
  ctaLabel: string;
  href: string;
  image_url: string;
  image_alt: string;
  is_active: boolean;
}

export interface ServiceApplication {
  id: number;
  serviceId: number;
  application_number: string;
  applicant_name: string;
  mobile_number: string;
  email: string;
  notes: string;
  status:
    | "submitted"
    | "under_review"
    | "waiting_documents"
    | "in_progress"
    | "completed"
    | "rejected"
    | "cancelled";
  staff_notes: string;
  created_at: Date;
  updated_at: Date;
}

export interface PaymentTransaction {
  id: number;
  reference_type: string;
  reference_id: number;
  amount: string;
  provider: string;
  provider_order_id: string;
  provider_payment_id: string;
  status: "created" | "pending" | "success" | "failed" | "refunded";
  created_at: Date;
  verified_at: Date | null;
}

export const serviceCategoriesMap = new Map<number, ServiceCategory>([
  [
    1,
    {
      id: 1,
      code: "csc",
      name: "CSC Government Services",
      description:
        "Assisted e-District certificates, welfare registrations, and citizen portal submissions.",
      is_active: true,
    },
  ],
  [
    2,
    {
      id: 2,
      code: "rto",
      name: "Driving Licence & RTO",
      description:
        "Guidance for learner licences, driving licence renewals, RC details, and RTO applications.",
      is_active: true,
    },
  ],
  [
    3,
    {
      id: 3,
      code: "id_cards",
      name: "PAN, Voter & ID Cards",
      description:
        "New applications, detail corrections, and smart PVC card printing for essential IDs.",
      is_active: true,
    },
  ],
  [
    4,
    {
      id: 4,
      code: "xerox",
      name: "Xerox & Printing",
      description:
        "High-speed colour and black-and-white prints, photocopying, scanning, and lamination.",
      is_active: true,
    },
  ],
  [
    5,
    {
      id: 5,
      code: "cards",
      name: "Online Card & PDF Centre",
      description:
        "Document formatting, PDF merging and compression, and digital card printout preparation.",
      is_active: true,
    },
  ],
  [
    6,
    {
      id: 6,
      code: "banking",
      name: "Banking & Utility Help",
      description:
        "Guided assistance with utility bill payments, receipts, and financial service forms.",
      is_active: true,
    },
  ],
  [
    7,
    {
      id: 7,
      code: "agriculture",
      name: "Agriculture & Farmer Support",
      description:
        "Support with PM-KISAN status checks, crop insurance forms, and farmer portal services.",
      is_active: true,
    },
  ],
  [
    8,
    {
      id: 8,
      code: "tracking",
      name: "Application Tracking",
      description:
        "Official government portal tracking guidance for PAN, Aadhaar, Voter ID, RTO, Certificates, PM-KISAN, and Welfare applications.",
      is_active: true,
    },
  ],
]);

const getCat = (id: number): ServiceCategory => {
  const cat = serviceCategoriesMap.get(id);
  if (!cat) {
    throw new Error(`Missing ServiceCategory ${id}`);
  }
  return cat;
};

function mapCscDetailToService(item: CscServiceDetail): Service {
  return {
    id: item.id,
    categoryId: 1,
    category: getCat(1),
    slug: item.slug,
    detailHref: `/services/csc/${item.slug}/`,
    subCategory: item.subCategory,
    name: item.name,
    description: item.description,
    indicative_fee: "",
    pricingText: item.charges.storeAssistanceCharge,
    processing_mode: "staff",
    processing_mode_display: "Staff processed",
    required_documents: item.requiredDocumentsSummary,
    keywords: item.searchKeywords,
    verificationStatus: item.verificationStatus,
    is_active: item.is_active,
  };
}

function mapRtoDetailToService(item: RtoServiceDetail): Service {
  return {
    id: item.id,
    categoryId: 2,
    category: getCat(2),
    slug: item.slug,
    detailHref: `/services/rto/${item.slug}/`,
    subCategory: item.subCategory,
    name: item.name,
    description: item.description,
    indicative_fee: "",
    pricingText: item.charges.storeAssistanceCharge,
    processing_mode: "staff",
    processing_mode_display: "Staff processed",
    required_documents: item.requiredDocumentsSummary,
    keywords: item.searchKeywords,
    verificationStatus: item.verificationStatus,
    is_active: item.is_active,
  };
}

function mapIdCardsDetailToService(item: IdCardsServiceDetail): Service {
  return {
    id: item.id,
    categoryId: 3,
    category: getCat(3),
    slug: item.slug,
    detailHref: `/services/id-cards/${item.slug}/`,
    subCategory: item.subCategory,
    name: item.name,
    description: item.description,
    indicative_fee: "",
    pricingText: item.charges.storeAssistanceCharge,
    processing_mode: "staff",
    processing_mode_display: "Staff processed",
    required_documents: item.requiredDocumentsSummary,
    keywords: item.searchKeywords,
    verificationStatus: item.verificationStatus,
    is_active: item.is_active,
  };
}

function mapPrintingDetailToService(item: PrintingServiceDetail): Service {
  return {
    id: item.id,
    categoryId: 4,
    category: getCat(4),
    slug: item.slug,
    detailHref: `/services/printing/${item.slug}/`,
    subCategory: item.subCategory,
    name: item.name,
    description: item.description,
    indicative_fee: "",
    pricingText: item.charges.storeAssistanceCharge,
    processing_mode: "staff",
    processing_mode_display: "Staff processed",
    required_documents: item.requiredDocumentsSummary,
    keywords: item.searchKeywords,
    verificationStatus: item.verificationStatus,
    is_active: item.is_active,
  };
}

function mapCardPdfDetailToService(item: CardPdfServiceDetail): Service {
  return {
    id: item.id,
    categoryId: 5,
    category: getCat(5),
    slug: item.slug,
    detailHref: item.canonicalRoute || `/services/card-pdf/${item.slug}/`,
    subCategory: item.subCategory,
    name: item.name,
    description: item.description,
    indicative_fee: "",
    pricingText: item.charges.storeAssistanceCharge,
    processing_mode: "staff",
    processing_mode_display: "Staff processed",
    required_documents: item.officialAuthority,
    keywords: item.searchKeywords,
    verificationStatus: item.verificationStatus,
    is_active: item.is_active,
  };
}

function mapBankingUtilityDetailToService(item: BankingUtilityServiceDetail): Service {
  return {
    id: item.id,
    categoryId: 6,
    category: getCat(6),
    slug: item.slug,
    detailHref: `/services/banking-utility/${item.slug}/`,
    subCategory: item.subCategory,
    name: item.name,
    description: item.description,
    indicative_fee: "",
    pricingText: item.charges.storeAssistanceCharge,
    processing_mode: "staff",
    processing_mode_display: "Staff processed",
    required_documents: item.preparationSummary,
    keywords: item.searchKeywords,
    verificationStatus: item.verificationStatus,
    is_active: item.is_active,
  };
}

function mapAgricultureDetailToService(item: AgricultureServiceDetail): Service {
  return {
    id: item.id,
    categoryId: 7,
    category: getCat(7),
    slug: item.slug,
    detailHref: item.canonicalRoute || `/services/agriculture/${item.slug}/`,
    subCategory: item.subCategory,
    name: item.name,
    description: item.description,
    indicative_fee: "",
    pricingText: item.charges.storeAssistanceCharge,
    processing_mode: "staff",
    processing_mode_display: "Staff processed",
    required_documents: item.preparationSummary,
    keywords: item.searchKeywords,
    verificationStatus: item.verificationStatus,
    is_active: item.is_active,
  };
}

function mapTrackingDetailToService(item: TrackingServiceDetail): Service {
  return {
    id: item.id,
    categoryId: 8,
    category: getCat(8),
    slug: item.slug,
    detailHref: item.canonicalRoute || `/track/${item.slug}/`,
    subCategory: item.subCategory,
    name: item.name,
    description: item.description,
    indicative_fee: "",
    pricingText: item.charges.storeAssistanceCharge,
    processing_mode: "staff",
    processing_mode_display: "Staff processed",
    required_documents: item.requiredDocumentsSummary,
    keywords: item.searchKeywords,
    verificationStatus: item.verificationStatus,
    is_active: item.is_active,
  };
}

const trackingAliasByExistingId = new Map<number, string>(
  getActiveTrackingServices()
    .filter((t) => t.isExistingReference && typeof t.existingServiceId === "number")
    .map((t) => [t.existingServiceId as number, `${t.name} ${t.searchKeywords}`]),
);

const rawServicesList: Service[] = [
  ...getActiveCscServices().map(mapCscDetailToService),
  ...getActiveRtoServices().map(mapRtoDetailToService),
  ...getActiveIdCardsServices().map(mapIdCardsDetailToService),
  ...getActivePrintingServices().map(mapPrintingDetailToService),
  ...getActiveCardPdfServices().map(mapCardPdfDetailToService),
  ...getActiveBankingUtilityServices().map(mapBankingUtilityDetailToService),
  ...getActiveAgricultureServices().map(mapAgricultureDetailToService),
  ...getNewTrackingServices().map(mapTrackingDetailToService),
  {
    id: 4,
    categoryId: 4,
    category: getCat(4),
    name: "High-Speed Xerox, Print & Lamination",
    detailHref: "/services/printing/",
    description:
      "A4 and Legal photocopying, colour laser printouts, document scanning, and thermal lamination.",
    indicative_fee: "10.00",
    processing_mode: "staff",
    processing_mode_display: "Staff processed",
    required_documents: "Original document or digital PDF/image file.",
    keywords: "photocopy printout color scan binding document",
    is_active: true,
  },
  {
    id: 5,
    categoryId: 5,
    category: getCat(5),
    name: "PVC Card Print & PDF Formatting",
    detailHref: "/services/card-pdf/",
    description:
      "Durable PVC ID card printing, document merging, PDF resizing, and official print layout preparation.",
    indicative_fee: "50.00",
    processing_mode: "staff",
    processing_mode_display: "Staff processed",
    required_documents: "Approved digital PDF or clear copy of the card.",
    keywords: "smart card aadhaar plastic id resize merge compress",
    is_active: true,
  },
];

export const servicesList: Service[] = rawServicesList.map((svc) => {
  const extraAlias = trackingAliasByExistingId.get(svc.id);
  if (!extraAlias) return svc;
  return {
    ...svc,
    keywords: [svc.keywords || "", extraAlias].filter(Boolean).join(" "),
  };
});

export const trackingCatalogServiceIds = new Set<number>(
  getActiveTrackingServices().map((t) =>
    t.isExistingReference && typeof t.existingServiceId === "number"
      ? t.existingServiceId
      : t.id,
  ),
);

export const productCategoriesMap = new Map<number, ProductCategory>([
  [
    1,
    {
      id: 1,
      name: "Stationery & Office",
      slug: "stationery-office",
      is_active: true,
    },
  ],
  [
    2,
    {
      id: 2,
      name: "Electronics & Gadgets",
      slug: "electronics-gadgets",
      is_active: true,
    },
  ],
  [
    3,
    {
      id: 3,
      name: "Electrical Accessories",
      slug: "electrical-accessories",
      is_active: true,
    },
  ],
]);

const getProdCat = (id: number): ProductCategory => {
  const cat = productCategoriesMap.get(id);
  if (!cat) {
    throw new Error(`Missing ProductCategory ${id}`);
  }
  return cat;
};

export const productsList: Product[] = [
  {
    id: 1,
    categoryId: 1,
    category: getProdCat(1),
    name: "A4 Printing Paper Ream (500 Sheets)",
    slug: "a4-printing-paper-ream",
    description:
      "75 GSM bright white multipurpose copier paper suitable for laser and inkjet printers.",
    sku: "US-STN-001",
    price: "290.00",
    stock_quantity: 24,
    image_url: "/static/core/images/product-a4-paper-ream.webp",
    image_alt:
      "Packaged ream of 500 white A4 printing paper sheets beside a neat stack of copier paper",
    keywords: "a4 paper sheets bundle office printer copier stationery",
    is_active: true,
    created_at: new Date("2026-12-01T10:00:00Z"),
  },
  {
    id: 2,
    categoryId: 2,
    category: getProdCat(2),
    name: "USB 3.2 High-Speed Flash Drive 64GB",
    slug: "usb-flash-drive-64gb",
    description:
      "Compact metal USB 3.2 pen drive for fast document backups and media transfers.",
    sku: "US-ELC-002",
    price: "499.00",
    stock_quantity: 15,
    image_url: "/static/core/images/product-usb-flash-drive.webp",
    image_alt: "Compact brushed silver metal USB 3.2 flash drive",
    keywords: "pendrive pen drive thumb drive storage memory electronics",
    is_active: true,
    created_at: new Date("2026-12-02T10:00:00Z"),
  },
  {
    id: 3,
    categoryId: 3,
    category: getProdCat(3),
    name: "4-Socket Surge Protector Extension Board",
    slug: "surge-protector-extension-board",
    description:
      "Heavy-duty 4-socket power strip with individual switches and 2-meter copper cord.",
    sku: "US-PWR-003",
    price: "449.00",
    stock_quantity: 12,
    image_url: "/static/core/images/product-surge-extension-board.webp",
    image_alt:
      "Four-socket surge protector electrical extension board with individual switches and power cord",
    keywords: "extension cord spike buster power strip plug socket electrical",
    is_active: true,
    created_at: new Date("2026-12-03T10:00:00Z"),
  },
  {
    id: 4,
    categoryId: 1,
    category: getProdCat(1),
    name: "Executive Spiral Notebook & Pen Set",
    slug: "executive-spiral-notebook-set",
    description:
      "Ruled A5 notebook with smooth 80 GSM pages paired with a refillable gel pen.",
    sku: "US-STN-004",
    price: "165.00",
    stock_quantity: 30,
    image_url: "/static/core/images/product-spiral-notebook-pen.webp",
    image_alt: "A5 hardcover spiral notebook paired with a matte refillable gel pen",
    keywords: "notebook diary pad gel pen stationery copy",
    is_active: true,
    created_at: new Date("2026-12-04T10:00:00Z"),
  },
];

export const promotionsList: PromotionCampaign[] = [
  {
    id: 1,
    kicker: "CSC Government Assistance",
    title: "Certificates, welfare forms & e-District guidance",
    description:
      "Visit User Store for clear document checklists and step-by-step assistance with Income, Caste, PRC, Ration Card, and Ayushman Bharat applications.",
    ctaLabel: "Explore CSC Services",
    href: "/services/csc/",
    image_url: "/static/core/images/promo-csc-assistance.webp",
    image_alt:
      "Local digital service centre desk with computer, application forms, and customer document verification assistance",
    is_active: true,
  },
  {
    id: 2,
    kicker: "Driving Licence & RTO",
    title: "Learner licence, DL renewal & vehicle support",
    description:
      "Get organized help with Learner Licence applications, DL renewals, address or name updates, RC checks, and Parivahan form submissions.",
    ctaLabel: "Explore RTO Services",
    href: "/services/?category=rto",
    image_url: "/static/core/images/promo-rto-driving.webp",
    image_alt:
      "Car key fob, blank vehicle registration folder, and hatchback car representing driving licence and RTO assistance",
    is_active: true,
  },
];

export const siteConfig = {
  brandName: VERIFIED_CONTACT_INFO.businessName,
  tagline: VERIFIED_CONTACT_INFO.tagline,
  assameseTagline: VERIFIED_CONTACT_INFO.assameseTagline,
  phoneDisplay: VERIFIED_CONTACT_INFO.phoneDisplay,
  phoneHref: VERIFIED_CONTACT_INFO.phoneHref,
  whatsappNumber: VERIFIED_CONTACT_INFO.whatsappNumber,
  whatsappUrl: VERIFIED_CONTACT_INFO.whatsappUrl,
  email: VERIFIED_CONTACT_INFO.email,
  emailHref: VERIFIED_CONTACT_INFO.emailHref,
  instagramUrl: VERIFIED_CONTACT_INFO.socialLinks[0]?.url || "https://www.instagram.com/user.store2020/",
  instagramHandle: VERIFIED_CONTACT_INFO.socialLinks[0]?.handle || "@user.store2020",
  developerName: VERIFIED_CONTACT_INFO.developerName,
};

export const serviceApplicationsMap = new Map<number, ServiceApplication>();
export const paymentTransactionsMap = new Map<number, PaymentTransaction>();
