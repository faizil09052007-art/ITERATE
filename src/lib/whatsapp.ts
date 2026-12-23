import { SITE_CONFIG } from "@/config/site";
import { formatINR } from "@/lib/format";
import type { GuestPricingBreakdown } from "@/lib/pricing";
import type { CartItem } from "@/types/product";

export interface CheckoutCustomerDetails {
  fullName: string;
  country: string;
  streetAddress: string;
  apartmentOrLandmark?: string;
  city: string;
  state: string;
  pinCode: string;
  phone: string;
}

export function normalizeIndianPhone(input: string): string | null {
  const digits = input.replace(/[^\d]/g, "");
  let tenDigits = digits;
  if (digits.length === 12 && digits.startsWith("91")) {
    tenDigits = digits.slice(2);
  } else if (digits.length === 11 && digits.startsWith("0")) {
    tenDigits = digits.slice(1);
  }
  if (!/^[6-9]\d{9}$/.test(tenDigits)) {
    return null;
  }
  return `+91 ${tenDigits}`;
}

export function isValidIndianPinCode(pinCode: string): boolean {
  return /^[1-9][0-9]{5}$/.test(pinCode.trim());
}

export function buildWhatsAppContactUrl(prefillMessage?: string): string {
  const base = SITE_CONFIG.contact.whatsappHref;
  if (!prefillMessage?.trim()) {
    return base;
  }
  const separator = base.includes("?") ? "&" : "?";
  return `${base}${separator}text=${encodeURIComponent(prefillMessage.trim())}`;
}

export function createOrderReference(date = new Date()): string {
  const yy = String(date.getFullYear()).slice(-2);
  const mm = String(date.getMonth() + 1).padStart(2, "0");
  const dd = String(date.getDate()).padStart(2, "0");
  const rand = Math.floor(1000 + Math.random() * 9000);
  return `ITR-${yy}${mm}${dd}-${rand}`;
}

export function formatOrderDate(date = new Date()): string {
  return new Intl.DateTimeFormat("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
  }).format(date);
}

export function formatDeliveryAddress(customer: CheckoutCustomerDetails): string {
  return [
    customer.streetAddress.trim(),
    customer.apartmentOrLandmark?.trim() || null,
    `${customer.city.trim()}, ${customer.state.trim()} - ${customer.pinCode.trim()}`,
    customer.country.trim() || "India",
  ]
    .filter(Boolean)
    .join(", ");
}

export function buildWhatsAppOrderMessage({
  orderRef,
  locality,
  customer,
  items,
  pricing,
}: {
  orderRef?: string;
  orderDate?: string;
  locality?: string | null;
  customer: CheckoutCustomerDetails;
  items: CartItem[];
  pricing: GuestPricingBreakdown;
}): string {
  const normalizedPhone =
    normalizeIndianPhone(customer.phone) ?? customer.phone.trim();

  const addressStreet = [
    customer.streetAddress.trim(),
    customer.apartmentOrLandmark?.trim() || null,
  ]
    .filter(Boolean)
    .join(", ");

  const countryTrimmed = customer.country.trim();
  const cityStatePin = `${customer.city.trim()}, ${customer.state.trim()} – ${customer.pinCode.trim()}${
    countryTrimmed && countryTrimmed.toLowerCase() !== "india"
      ? `, ${countryTrimmed}`
      : ""
  }`;

  const productBlocks = items.flatMap((item, index) => [
    ...(index > 0 ? [""] : []),
    `Product: ${item.name}`,
    `Size: ${item.size}`,
    `Colour: ${item.colorName}`,
    `Quantity: ${item.quantity}`,
    `Product Price: ${formatINR(item.price)}`,
  ]);

  const shippingLabel =
    pricing.shippingCharge === 0 ? "FREE" : formatINR(pricing.shippingCharge);

  return [
    "THE ITERATE – NEW ORDER",
    "",
    "Order Details",
    "------------------------------",
    `Order Reference: ${orderRef ?? "Pending"}`,
    `Customer Name: ${customer.fullName.trim()}`,
    `Phone Number: ${normalizedPhone}`,
    "",
    "Delivery Address:",
    addressStreet,
    ...(locality ? [`Locality: ${locality}, Tamil Nadu`] : []),
    cityStatePin,
    "",
    "Product Details",
    "------------------------------",
    ...productBlocks,
    "",
    `Subtotal: ${formatINR(pricing.subtotal)}`,
    ...(pricing.discount > 0
      ? [`Discount (5%): -${formatINR(pricing.discount)}`]
      : []),
    `Shipping: ${shippingLabel}`,
    `Total Amount: ${formatINR(pricing.finalTotal)}`,
    "",
    "------------------------------",
    "Please verify this order before processing.",
    "Order Summary Image: Please find the attached order image.",
  ].join("\n");
}

export function buildWhatsAppOrderUrl(input: {
  orderRef?: string;
  orderDate?: string;
  locality?: string | null;
  customer: CheckoutCustomerDetails;
  items: CartItem[];
  pricing: GuestPricingBreakdown;
}): { message: string; url: string } {
  const message = buildWhatsAppOrderMessage(input);
  const url = buildWhatsAppContactUrl(message);
  return { message, url };
}
