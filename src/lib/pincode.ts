import { SITE_CONFIG } from "@/config/site";

export const PINCODE_MESSAGES = {
  unavailable: "Sorry! We currently deliver only within Tamil Nadu.",
  invalid: "Please enter a valid 6-digit PIN code.",
  checkRequired: "Please check your delivery PIN code before adding to cart.",
  serviceUnavailable: "Unable to verify your location. Please try again.",
} as const;

export interface VerifiedPincodeState {
  pincode: string;
  state: "TAMIL NADU";
  district: string;
  locality: string;
  localities: string[];
  shippingCharge: number;
  isFreeShipping: boolean;
  verificationToken: string;
  verifiedAt: number;
}

export function isSixDigitIndianPincodeFormat(input: string): boolean {
  return /^[1-9][0-9]{5}$/.test(input.trim());
}

export function getDistrictShippingRateINR(
  district?: string | null
): number {
  const normalizedDistrict = district?.trim().toUpperCase();
  if (
    normalizedDistrict &&
    Object.prototype.hasOwnProperty.call(
      SITE_CONFIG.brand.districtShippingRatesINR,
      normalizedDistrict
    )
  ) {
    return SITE_CONFIG.brand.districtShippingRatesINR[normalizedDistrict];
  }
  return SITE_CONFIG.brand.standardShippingINR;
}

export function formatDeliveryLocationSummary(locality: string): string {
  return `Delivery available in ${locality}, Tamil Nadu.`;
}
