import type { ProductCategory } from "@/types/product";

export interface NavItem {
  label: string;
  href: string;
  category?: ProductCategory;
}

const DEFAULT_PHONE = "+91 7339550013";
const DEFAULT_WHATSAPP_URL = "https://wa.me/917339550013";
const DEFAULT_INSTAGRAM_HANDLE = "@theiterate.in";
const DEFAULT_INSTAGRAM_URL =
  "https://www.instagram.com/theiterate.in?jplx=MXc2NGNydHltZWJxbA%3D%3D&utm_source=qr";

export const SITE_CONFIG = {
  brand: {
    name: "THE ITERATE",
    tagline: "Measured Menswear. Refined Daily.",
    description:
      "Refining everyday style through thoughtful design — shirts, tailored trousers, and essential tees built for effortless daily wear.",
    origin: "THE ITERATE India",
    currency: "INR",
    locale: "en-IN",
    discountPercent: 15,
    discountLabel: "15% OFF",
    standardShippingINR: 49,
    freeShippingThresholdINR: 1999,
    orderDiscountThresholdINR: 2499,
    orderDiscountPercent: 5,
    districtShippingRatesINR: {
      CHENNAI: 69,
      KANNIYAKUMARI: 69,
      KANYAKUMARI: 69,
      THIRUVARUR: 59,
      TIRUVARUR: 59,
    } as Record<string, number>,
  },
  announcements: [
    "FREE SHIPPING ON ORDERS ABOVE ₹1,999",
    "GET EXTRA 5% OFF ON ORDERS ABOVE ₹2,499",
  ],
  navigation: [
    { label: "Home", href: "/" },
    { label: "Shop", href: "/shop" },
    { label: "Shirts", href: "/shop?category=shirts", category: "shirts" },
    { label: "Pants", href: "/shop?category=pants", category: "pants" },
    { label: "T-Shirts", href: "/shop?category=t-shirts", category: "t-shirts" },
    { label: "Contact", href: "/contact" },
  ] satisfies NavItem[],
  contact: {
    phone: process.env.NEXT_PUBLIC_BUSINESS_CONTACT_PHONE || DEFAULT_PHONE,
    phoneHref: `tel:${(process.env.NEXT_PUBLIC_BUSINESS_CONTACT_PHONE || DEFAULT_PHONE).replace(/[^\d+]/g, "")}`,
    whatsappNumber:
      process.env.NEXT_PUBLIC_BUSINESS_WHATSAPP_NUMBER || DEFAULT_PHONE,
    whatsappHref:
      process.env.NEXT_PUBLIC_BUSINESS_WHATSAPP_HREF || DEFAULT_WHATSAPP_URL,
    instagramHandle:
      process.env.NEXT_PUBLIC_BUSINESS_INSTAGRAM_HANDLE || DEFAULT_INSTAGRAM_HANDLE,
    instagramHref:
      process.env.NEXT_PUBLIC_BUSINESS_INSTAGRAM_HREF || DEFAULT_INSTAGRAM_URL,
    supportEmail: process.env.NEXT_PUBLIC_BUSINESS_SUPPORT_EMAIL?.trim() || "",
    atelierAddress:
      process.env.NEXT_PUBLIC_BUSINESS_ATELIER_ADDRESS?.trim() || "",
    supportHours: "Always Open · Mon – Sun, 24/7 IST",
  },
  footer: {
    shopLinks: [
      { label: "All Menswear", href: "/shop" },
      { label: "Shirts", href: "/shop?category=shirts" },
      { label: "Pants", href: "/shop?category=pants" },
      { label: "T-Shirts", href: "/shop?category=t-shirts" },
      { label: "Wishlist", href: "/wishlist" },
      { label: "Search Catalog", href: "/search" },
    ],
    supportLinks: [
      { label: "Contact Atelier", href: "/contact" },
      { label: "Shopping Bag", href: "/cart" },
      { label: "Shipping Policy", href: "/policies/shipping" },
      { label: "Returns & Exchanges", href: "/policies/returns" },
    ],
    legalLinks: [
      { label: "Privacy Policy", href: "/policies/privacy" },
      { label: "Terms & Conditions", href: "/policies/terms" },
      { label: "Shipping Policy", href: "/policies/shipping" },
      { label: "Cancellation Policy", href: "/policies/cancellation" },
      { label: "Return Policy", href: "/policies/returns" },
      { label: "Exchange Policy", href: "/policies/exchange" },
      { label: "Refund Policy", href: "/policies/refund" },
    ],
  },
} as const;
