import { z } from "zod";
import {
  formatDeliveryLocationSummary,
  PINCODE_MESSAGES,
} from "@/lib/pincode";
import { errorJson, handleApiError, okJson } from "@/lib/server/http";
import {
  lookupTamilNaduPincode,
  signPincodeVerificationToken,
} from "@/lib/server/tamil-nadu-pincode";
import { indianPinCodeSchema } from "@/lib/server/validation";

const pincodeCheckSchema = z.object({
  pincode: z.string().trim(),
});

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { pincode } = pincodeCheckSchema.parse(body);

    const parsedPin = indianPinCodeSchema.safeParse(pincode);
    if (!parsedPin.success) {
      return errorJson(PINCODE_MESSAGES.invalid, 400, "INVALID_PINCODE");
    }

    const lookup = lookupTamilNaduPincode(parsedPin.data);
    if (!lookup.serviceable || !lookup.locality) {
      return okJson({
        pincode: lookup.pincode,
        serviceable: false,
        state: null,
        district: null,
        locality: null,
        localities: [],
        isFreeShipping: false,
        shippingCharge: null,
        message: PINCODE_MESSAGES.unavailable,
      });
    }

    const verificationToken = await signPincodeVerificationToken(lookup.pincode);

    return okJson({
      pincode: lookup.pincode,
      serviceable: true,
      state: lookup.state,
      district: lookup.district,
      locality: lookup.locality,
      localities: lookup.localities,
      isFreeShipping: lookup.isFreeShipping,
      shippingCharge: lookup.shippingCharge,
      verificationToken,
      message: formatDeliveryLocationSummary(lookup.locality),
    });
  } catch (err) {
    return handleApiError(err);
  }
}
