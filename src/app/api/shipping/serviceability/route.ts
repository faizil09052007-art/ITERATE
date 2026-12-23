import { z } from "zod";
import { PINCODE_MESSAGES } from "@/lib/pincode";
import { errorJson, handleApiError, okJson } from "@/lib/server/http";
import { serverEnv } from "@/lib/server/env";
import {
  checkPincodeServiceability,
  isShiprocketConfigured,
  ShiprocketError,
} from "@/lib/server/shiprocket";
import { lookupTamilNaduPincode } from "@/lib/server/tamil-nadu-pincode";
import { indianPinCodeSchema } from "@/lib/server/validation";

const schema = z.object({
  deliveryPincode: indianPinCodeSchema,
  cod: z.boolean().default(true),
  weightKg: z.number().positive().max(50).optional(),
});

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const parsed = schema.parse(body);

    const tnLookup = lookupTamilNaduPincode(parsed.deliveryPincode);
    if (!tnLookup.serviceable) {
      return errorJson(
        PINCODE_MESSAGES.unavailable,
        422,
        "PINCODE_NOT_SERVICEABLE"
      );
    }

    if (!isShiprocketConfigured()) {
      return errorJson(
        "Shiprocket shipping is not configured.",
        503,
        "SHIPROCKET_NOT_CONFIGURED"
      );
    }
    const pickupPincode = serverEnv.shiprocketPickupPincode;
    if (!pickupPincode) {
      return errorJson(
        "Shiprocket pickup pincode is not configured.",
        503,
        "SHIPROCKET_PICKUP_PINCODE_NOT_CONFIGURED"
      );
    }

    const weightKg =
      parsed.weightKg ??
      (process.env.SHIPROCKET_PACKAGE_WEIGHT_GRAMS
        ? Number(process.env.SHIPROCKET_PACKAGE_WEIGHT_GRAMS) / 1000
        : undefined);
    if (!weightKg || !Number.isFinite(weightKg) || weightKg <= 0) {
      return errorJson(
        "Package weight is not configured. Set SHIPROCKET_PACKAGE_WEIGHT_GRAMS.",
        503,
        "SHIPMENT_PACKAGE_WEIGHT_NOT_CONFIGURED"
      );
    }

    const data = await checkPincodeServiceability({
      pickupPincode,
      deliveryPincode: parsed.deliveryPincode,
      cod: parsed.cod,
      weight: weightKg,
    });
    return okJson({ serviceability: data });
  } catch (err) {
    if (err instanceof ShiprocketError) {
      return errorJson(err.message, err.status, "SHIPROCKET_ERROR");
    }
    return handleApiError(err);
  }
}
