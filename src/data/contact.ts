import type { Service } from "./store.js";

export interface VerifiedSocialLink {
  id: "instagram";
  label: string;
  handle: string;
  url: string;
  verified: boolean;
}

export interface StorePhysicalAddressConfig {
  verified: boolean;
  line1: string | null;
  cityStatePin: string | null;
  fullAddress: string | null;
  fallbackText: string;
}

export interface StoreGoogleMapsConfig {
  verified: boolean;
  destinationUrl: string | null;
  embedUrl: string | null;
}

export interface StoreBusinessHoursConfig {
  verified: boolean;
  mondayToSaturday: string | null;
  sunday: string | null;
  publicHolidays: string | null;
  specialHours: string | null;
  fallbackText: string;
}

export interface VerifiedContactConfiguration {
  businessName: string;
  tagline: string;
  assameseTagline: string;
  phoneDisplay: string;
  phoneHref: string;
  whatsappNumber: string;
  whatsappDisplay: string;
  whatsappUrl: string;
  email: string;
  emailHref: string;
  physicalAddress: StorePhysicalAddressConfig;
  googleMaps: StoreGoogleMapsConfig;
  businessHours: StoreBusinessHoursConfig;
  socialLinks: VerifiedSocialLink[];
  developerName: string;
}

export const VERIFIED_CONTACT_INFO: VerifiedContactConfiguration = {
  businessName: "User Store",
  tagline: "Aapki Apni Dukan.",
  assameseTagline: "আপোনাৰ আমাৰ দোকান",
  phoneDisplay: "+91 8099299492",
  phoneHref: "tel:+918099299492",
  whatsappNumber: "918099299492",
  whatsappDisplay: "+91 8099299492",
  whatsappUrl: "https://wa.me/918099299492",
  email: "userstore548@gmail.com",
  emailHref: "mailto:userstore548@gmail.com",
  physicalAddress: {
    verified: false,
    line1: null,
    cityStatePin: null,
    fullAddress: null,
    fallbackText: "Contact User Store for store location and directions.",
  },
  googleMaps: {
    verified: false,
    destinationUrl: null,
    embedUrl: null,
  },
  businessHours: {
    verified: false,
    mondayToSaturday: null,
    sunday: null,
    publicHolidays: null,
    specialHours: null,
    fallbackText: "Contact User Store to confirm today's opening hours.",
  },
  socialLinks: [
    {
      id: "instagram",
      label: "Instagram",
      handle: "@user.store2020",
      url: "https://www.instagram.com/user.store2020/",
      verified: true,
    },
  ],
  developerName: "Wexdi Software Services",
};

export const CONTACT_PRIVACY_NOTICE =
  "Please do not include Aadhaar numbers, PAN numbers, banking details, passwords, OTPs or sensitive documents in your enquiry.";

export const MAX_ENQUIRY_MESSAGE_LENGTH = 500;

export type ContactEnquiryCategoryCode =
  | "general"
  | "online_store"
  | "csc"
  | "rto"
  | "id_cards"
  | "printing"
  | "card_pdf"
  | "banking_utility"
  | "agriculture"
  | "tracking"
  | "other";

export interface ContactEnquiryCategoryOption {
  code: ContactEnquiryCategoryCode;
  label: string;
  supportsServiceSelection: boolean;
}

export const CONTACT_ENQUIRY_CATEGORIES: ContactEnquiryCategoryOption[] = [
  { code: "general", label: "General Enquiry", supportsServiceSelection: false },
  { code: "online_store", label: "Online Store", supportsServiceSelection: false },
  { code: "csc", label: "CSC Government Services", supportsServiceSelection: true },
  { code: "rto", label: "Driving Licence & RTO", supportsServiceSelection: true },
  { code: "id_cards", label: "PAN, Voter & ID Cards", supportsServiceSelection: true },
  { code: "printing", label: "Xerox & Printing", supportsServiceSelection: true },
  { code: "card_pdf", label: "Online Card & PDF Centre", supportsServiceSelection: true },
  { code: "banking_utility", label: "Banking & Utility Help", supportsServiceSelection: true },
  { code: "agriculture", label: "Agriculture & Farmer Support", supportsServiceSelection: true },
  { code: "tracking", label: "Application Tracking", supportsServiceSelection: true },
  { code: "other", label: "Other Assistance", supportsServiceSelection: false },
];

export interface ContactServiceOption {
  id: number;
  slug: string;
  name: string;
}

export interface ContactEnquiryCategoryWithServices extends ContactEnquiryCategoryOption {
  services: ContactServiceOption[];
}

export interface ContactFaqItem {
  question: string;
  answer: string;
  linkLabel?: string;
  linkHref?: string;
}

export const CONTACT_PAGE_FAQS: ContactFaqItem[] = [
  {
    question: "How can I contact User Store?",
    answer:
      "You can call us directly at +91 8099299492, send a WhatsApp message to +91 8099299492, email userstore548@gmail.com, or follow updates on Instagram (@user.store2020).",
  },
  {
    question: "Can I enquire about services through WhatsApp?",
    answer:
      "Yes. Use the WhatsApp enquiry builder on this page or open any individual service guide to review required documents and message User Store directly.",
    linkLabel: "Browse Digital Services",
    linkHref: "/services/",
  },
  {
    question: "Where is User Store located?",
    answer:
      "Contact User Store directly via WhatsApp or call +91 8099299492 for confirmed store location and directions before your visit.",
  },
  {
    question: "What are the store opening hours?",
    answer:
      "Please contact User Store on WhatsApp or phone to confirm today's opening hours and counter availability before visiting.",
  },
  {
    question: "Can I check my application status?",
    answer:
      "Yes. Visit our Application Tracking page to access verified official government tracking portals or request guidance on an application submitted at User Store.",
    linkLabel: "Track Your Application",
    linkHref: "/track/",
  },
  {
    question: "Can I request a product that is not listed?",
    answer:
      "Yes. Visit the Online Store page to use the custom product request helper or ask about product availability on WhatsApp.",
    linkLabel: "Browse Online Store",
    linkHref: "/shop/",
  },
  {
    question: "Can I enquire about printing charges?",
    answer:
      "Yes. Select Xerox & Printing in the enquiry section above or view our Printing Services page for black-and-white, colour, scanning, binding, and lamination details.",
    linkLabel: "Xerox & Printing Services",
    linkHref: "/services/printing/",
  },
  {
    question: "Does User Store accept online payments?",
    answer:
      "Online payment checkout is not active on this website. Please contact User Store via WhatsApp or phone to confirm pricing and accepted store payment methods.",
  },
];

export const CONTACT_QUICK_LINKS = [
  {
    label: "Browse Services",
    description: "CSC, RTO, ID cards, banking & farmer support",
    href: "/services/",
  },
  {
    label: "Browse Store",
    description: "Stationery, electronics & electrical essentials",
    href: "/shop/",
  },
  {
    label: "Track Your Application",
    description: "Verified official status portals & guidance",
    href: "/track/",
  },
  {
    label: "Xerox & Printing Services",
    description: "Printing, photocopying, scanning & binding",
    href: "/services/printing/",
  },
];

function getServicesForEnquiryCategory(
  categoryCode: ContactEnquiryCategoryCode,
  activeServices: Service[],
  trackingServiceIds: Set<number>,
): ContactServiceOption[] {
  let matched: Service[] = [];
  if (categoryCode === "csc") {
    matched = activeServices.filter((s) => s.category.code === "csc");
  } else if (categoryCode === "rto") {
    matched = activeServices.filter((s) => s.category.code === "rto");
  } else if (categoryCode === "id_cards") {
    matched = activeServices.filter((s) => s.category.code === "id_cards");
  } else if (categoryCode === "printing") {
    matched = activeServices.filter(
      (s) => s.category.code === "xerox" || s.category.code === "printing",
    );
  } else if (categoryCode === "card_pdf") {
    matched = activeServices.filter((s) => s.category.code === "cards");
  } else if (categoryCode === "banking_utility") {
    matched = activeServices.filter((s) => s.category.code === "banking");
  } else if (categoryCode === "agriculture") {
    matched = activeServices.filter((s) => s.category.code === "agriculture");
  } else if (categoryCode === "tracking") {
    matched = activeServices.filter((s) => trackingServiceIds.has(s.id));
  }

  return matched.map((s) => ({
    id: s.id,
    slug: s.slug || String(s.id),
    name: s.name,
  }));
}

export function buildContactEnquiryCatalog(
  allServices: Service[],
  trackingServiceIds: Set<number>,
): ContactEnquiryCategoryWithServices[] {
  const activeServices = allServices.filter((s) => s.is_active === true);
  return CONTACT_ENQUIRY_CATEGORIES.map((cat) => ({
    ...cat,
    services: cat.supportsServiceSelection
      ? getServicesForEnquiryCategory(cat.code, activeServices, trackingServiceIds)
      : [],
  }));
}

export function containsUnsafeMarkup(input: string): boolean {
  if (!input) return false;
  return (
    /<\/?[a-z!/][^>]*>/i.test(input) ||
    /[<>]/.test(input) ||
    /javascript\s*:/i.test(input) ||
    /on(?:error|load|click|mouseover|focus)\s*=/i.test(input)
  );
}

export function normalizeEnquiryMessage(raw: string): string {
  return String(raw || "")
    .replace(/\r\n?/g, "\n")
    .trim();
}

export interface ContactEnquiryValidationResult {
  valid: boolean;
  error?: string;
  categoryLabel?: string;
  serviceName?: string;
  sanitizedMessage?: string;
  messageText?: string;
  whatsappUrl?: string;
}

export function validateAndBuildContactWhatsapp(
  input: {
    categoryCode: string;
    serviceValue?: string;
    message?: string;
  },
  catalog: ContactEnquiryCategoryWithServices[],
  whatsappNumber = VERIFIED_CONTACT_INFO.whatsappNumber,
): ContactEnquiryValidationResult {
  const cleanCategory = String(input.categoryCode || "").trim();
  const category = catalog.find((c) => c.code === cleanCategory);
  if (!category) {
    return {
      valid: false,
      error: "Please select a valid enquiry category.",
    };
  }

  const rawService = String(input.serviceValue || "").trim();
  let selectedServiceName: string | undefined;
  if (rawService) {
    if (!category.supportsServiceSelection) {
      return {
        valid: false,
        error: "Service selection is not applicable for the chosen category.",
      };
    }
    const matchedService = category.services.find(
      (s) => s.slug === rawService || String(s.id) === rawService || s.name === rawService,
    );
    if (!matchedService) {
      return {
        valid: false,
        error: "Please choose a valid active service from the selected category.",
      };
    }
    selectedServiceName = matchedService.name;
  }

  const normalizedMessage = normalizeEnquiryMessage(input.message || "");
  if (containsUnsafeMarkup(normalizedMessage)) {
    return {
      valid: false,
      error: "Please enter plain text only without HTML tags or scripts.",
    };
  }

  const messageLength = Array.from(normalizedMessage).length;
  if (messageLength > MAX_ENQUIRY_MESSAGE_LENGTH) {
    return {
      valid: false,
      error: `Please keep your enquiry message within ${MAX_ENQUIRY_MESSAGE_LENGTH} characters.`,
    };
  }

  const lines: string[] = [
    "Hello User Store,",
    "",
    "I would like assistance with the following enquiry.",
    "",
    `Category: ${category.label}`,
  ];

  if (selectedServiceName) {
    lines.push(`Service: ${selectedServiceName}`);
  }
  if (normalizedMessage) {
    lines.push(`Enquiry: ${normalizedMessage}`);
  }

  lines.push("", "Please guide me on the next steps.", "", "Thank you.");

  const messageText = lines.join("\n");
  const whatsappUrl = `https://wa.me/${whatsappNumber}?text=${encodeURIComponent(messageText)}`;

  return {
    valid: true,
    categoryLabel: category.label,
    serviceName: selectedServiceName,
    sanitizedMessage: normalizedMessage,
    messageText,
    whatsappUrl,
  };
}

export function buildVerifiedWhatsappUrl(
  message: string,
  whatsappNumber = VERIFIED_CONTACT_INFO.whatsappNumber,
): string {
  return `https://wa.me/${whatsappNumber}?text=${encodeURIComponent(message)}`;
}
