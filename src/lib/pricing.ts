import { SITE_CONFIG } from "@/config/site";
import { getDisplayOriginalPrice, PRODUCT_DISCOUNT_PERCENT } from "@/lib/format";
import { getDistrictShippingRateINR } from "@/lib/pincode";

export const FIXED_SHIPPING_INR = SITE_CONFIG.brand.standardShippingINR;
export const FREE_SHIPPING_THRESHOLD_INR =
  SITE_CONFIG.brand.freeShippingThresholdINR;
export const ORDER_DISCOUNT_THRESHOLD_INR =
  SITE_CONFIG.brand.orderDiscountThresholdINR;
export const ORDER_DISCOUNT_PERCENT = SITE_CONFIG.brand.orderDiscountPercent;

export interface PricingLineItem {
  price: number;
  quantity: number;
}

export interface ShippingPricingOptions {
  pincode?: string | null;
  district?: string | null;
  isFreeShipping?: boolean;
  shippingCharge?: number | null;
  freeShippingThresholdINR?: number;
  standardShippingINR?: number;
  districtShippingRates?: Record<string, number>;
  orderDiscountThresholdINR?: number;
  orderDiscountPercent?: number;
  discountActive?: boolean;
}

export interface GuestPricingBreakdown {
  originalSubtotal: number;
  subtotal: number;
  discountSavings: number;
  discountPercent: number;
  discount: number;
  orderDiscountPercent: number;
  qualifiesForOrderDiscount: boolean;
  discountedSubtotal: number;
  districtShippingCharge: number;
  shippingCharge: number;
  isFreeShipping: boolean;
  freeShippingReason: "order_above_1999" | null;
  finalTotal: number;
  standardShippingINR: number;
  freeShippingThresholdINR: number;
  orderDiscountThresholdINR: number;
}

/**
 * Shared guest order pricing calculator used across product pages, cart,
 * checkout, WhatsApp handoff, order summary PNG, and backend validation.
 *
 * Rules:
 * - Configured item.price is the product selling price; display original price uses 15% markup formula.
 * - Automatic 5% discount when product subtotal >= ₹2,499 (computed before shipping).
 * - Automatic FREE shipping when product subtotal >= ₹1,999 (all Tamil Nadu locations).
 * - For orders < ₹1,999: Chennai/Kanniyakumari = ₹69; Thiruvarur = ₹59; other TN districts = ₹49.
 */
export function calculateGuestOrderPricing(
  items: PricingLineItem[],
  shippingOptions?: ShippingPricingOptions | string | null
): GuestPricingBreakdown {
  const originalSubtotal = items.reduce(
    (sum, item) => sum + getDisplayOriginalPrice(item.price) * item.quantity,
    0
  );
  const subtotal =
    Math.round(
      items.reduce((sum, item) => sum + item.price * item.quantity, 0) * 100
    ) / 100;

  const optObj =
    typeof shippingOptions === "object" && shippingOptions !== null
      ? shippingOptions
      : null;

  const activeFreeThreshold =
    typeof optObj?.freeShippingThresholdINR === "number"
      ? optObj.freeShippingThresholdINR
      : FREE_SHIPPING_THRESHOLD_INR;
  const activeStandardShipping =
    typeof optObj?.standardShippingINR === "number"
      ? optObj.standardShippingINR
      : FIXED_SHIPPING_INR;
  const activeDiscountThreshold =
    typeof optObj?.orderDiscountThresholdINR === "number"
      ? optObj.orderDiscountThresholdINR
      : ORDER_DISCOUNT_THRESHOLD_INR;
  const activeDiscountPercent =
    optObj?.discountActive === false
      ? 0
      : typeof optObj?.orderDiscountPercent === "number"
        ? optObj.orderDiscountPercent
        : ORDER_DISCOUNT_PERCENT;

  const district = optObj ? optObj.district ?? null : null;
  const customDistrictRate =
    district && optObj?.districtShippingRates
      ? optObj.districtShippingRates[district.trim().toUpperCase()]
      : undefined;

  const explicitDistrictRate =
    typeof optObj?.shippingCharge === "number" &&
    Number.isFinite(optObj.shippingCharge) &&
    optObj.shippingCharge > 0
      ? optObj.shippingCharge
      : typeof customDistrictRate === "number"
        ? customDistrictRate
        : null;

  const districtShippingCharge =
    explicitDistrictRate !== null
      ? explicitDistrictRate
      : district
        ? getDistrictShippingRateINR(district)
        : activeStandardShipping;

  const qualifiesForOrderDiscount =
    activeDiscountPercent > 0 && subtotal >= activeDiscountThreshold;
  const discount = qualifiesForOrderDiscount
    ? Math.round(((subtotal * activeDiscountPercent) / 100) * 100) / 100
    : 0;
  const discountedSubtotal = Math.max(
    0,
    Math.round((subtotal - discount) * 100) / 100
  );

  const qualifiesForSubtotalFreeShipping = subtotal >= activeFreeThreshold;
  const isFreeShipping = subtotal > 0 && qualifiesForSubtotalFreeShipping;

  const freeShippingReason: GuestPricingBreakdown["freeShippingReason"] =
    subtotal > 0 && qualifiesForSubtotalFreeShipping ? "order_above_1999" : null;

  const shippingCharge =
    subtotal <= 0 ? 0 : isFreeShipping ? 0 : districtShippingCharge;
  const finalTotal =
    subtotal > 0
      ? Math.round((discountedSubtotal + shippingCharge) * 100) / 100
      : 0;
  const discountSavings = Math.max(
    0,
    Math.round((originalSubtotal - subtotal) * 100) / 100
  );

  return {
    originalSubtotal,
    subtotal,
    discountSavings,
    discountPercent: PRODUCT_DISCOUNT_PERCENT,
    discount,
    orderDiscountPercent: qualifiesForOrderDiscount ? activeDiscountPercent : 0,
    qualifiesForOrderDiscount,
    discountedSubtotal,
    districtShippingCharge,
    shippingCharge,
    isFreeShipping,
    freeShippingReason,
    finalTotal,
    standardShippingINR: activeStandardShipping,
    freeShippingThresholdINR: activeFreeThreshold,
    orderDiscountThresholdINR: activeDiscountThreshold,
  };
}
