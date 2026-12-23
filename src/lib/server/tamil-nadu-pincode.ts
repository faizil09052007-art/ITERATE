import {
  getDistrictShippingRateINR,
  isSixDigitIndianPincodeFormat,
} from "@/lib/pincode";
import { serverEnv } from "@/lib/server/env";
import tamilNaduPincodesJson from "@/lib/server/tamil-nadu-pincodes.json";

interface RawPincodeEntry {
  d: string;
  o: string[];
}

const TAMIL_NADU_PINCODES = tamilNaduPincodesJson as Record<
  string,
  RawPincodeEntry
>;
const TOKEN_TTL_MS = 24 * 60 * 60 * 1000;

export interface TamilNaduLookupResult {
  pincode: string;
  validFormat: boolean;
  serviceable: boolean;
  state: "TAMIL NADU" | null;
  district: string | null;
  locality: string | null;
  localities: string[];
  isFreeShipping: boolean;
  shippingCharge: number | null;
}

export function lookupTamilNaduPincode(rawPincode: string): TamilNaduLookupResult {
  const pincode = rawPincode.trim();
  if (!isSixDigitIndianPincodeFormat(pincode)) {
    return {
      pincode,
      validFormat: false,
      serviceable: false,
      state: null,
      district: null,
      locality: null,
      localities: [],
      isFreeShipping: false,
      shippingCharge: null,
    };
  }

  if (Object.prototype.hasOwnProperty.call(TAMIL_NADU_PINCODES, pincode)) {
    const entry = TAMIL_NADU_PINCODES[pincode];
    const localities = Array.isArray(entry.o) ? entry.o : [];
    const district = entry.d || "TAMIL NADU";
    const primaryLocality = localities[0] || district;
    const shippingCharge = getDistrictShippingRateINR(district);

    return {
      pincode,
      validFormat: true,
      serviceable: true,
      state: "TAMIL NADU",
      district,
      locality: primaryLocality,
      localities,
      isFreeShipping: false,
      shippingCharge,
    };
  }

  return {
    pincode,
    validFormat: true,
    serviceable: false,
    state: null,
    district: null,
    locality: null,
    localities: [],
    isFreeShipping: false,
    shippingCharge: null,
  };
}

export function resolveVerifiedLocality(
  lookup: TamilNaduLookupResult,
  requestedLocality?: string | null
): string | null {
  if (!lookup.serviceable || lookup.localities.length === 0) {
    return lookup.locality;
  }
  const trimmed = requestedLocality?.trim().toLowerCase();
  if (!trimmed) return lookup.locality;
  const matched = lookup.localities.find(
    (loc) => loc.toLowerCase() === trimmed
  );
  return matched ?? lookup.locality;
}

function getSigningSecret(): string {
  return (
    process.env.PINCODE_VERIFICATION_SECRET?.trim() ||
    serverEnv.shiprocketPassword ||
    "iterate-tamil-nadu-pincode-hmac-v1"
  );
}

function toBase64Url(bytes: Uint8Array): string {
  let binary = "";
  for (let i = 0; i < bytes.length; i += 1) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

async function hmacSign(payload: string): Promise<string> {
  const encoder = new TextEncoder();
  const key = await crypto.subtle.importKey(
    "raw",
    encoder.encode(getSigningSecret()),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"]
  );
  const signature = await crypto.subtle.sign(
    "HMAC",
    key,
    encoder.encode(payload)
  );
  return toBase64Url(new Uint8Array(signature));
}

function constantTimeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i += 1) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

export async function signPincodeVerificationToken(
  pincode: string,
  nowMs = Date.now()
): Promise<string> {
  const expiresAt = nowMs + TOKEN_TTL_MS;
  const payload = `${pincode}.${expiresAt}`;
  const sig = await hmacSign(payload);
  return `${payload}.${sig}`;
}

export async function verifyPincodeVerificationToken(
  token: string,
  expectedPincode: string,
  nowMs = Date.now()
): Promise<boolean> {
  if (typeof token !== "string") return false;
  const parts = token.trim().split(".");
  if (parts.length !== 3) return false;

  const [pin, expStr, providedSig] = parts;
  if (pin !== expectedPincode.trim()) return false;

  const expiresAt = Number(expStr);
  if (!Number.isFinite(expiresAt) || expiresAt < nowMs) return false;

  const lookup = lookupTamilNaduPincode(pin);
  if (!lookup.serviceable) return false;

  const expectedSig = await hmacSign(`${pin}.${expStr}`);
  return constantTimeEqual(providedSig, expectedSig);
}
