import { z } from "zod";
import { MOCK_PRODUCTS } from "@/data/products";
import { getVariantStock } from "@/lib/format";
import { PINCODE_MESSAGES } from "@/lib/pincode";
import { calculateGuestOrderPricing } from "@/lib/pricing";
import { createPendingOrderWithReservations } from "@/lib/server/admin-orders";
import { fetchProductsFromDb } from "@/lib/server/catalog-db";
import { errorJson, handleApiError, okJson } from "@/lib/server/http";
import {
  getStoreSettings,
  isDiscountCurrentlyValid,
} from "@/lib/server/store-settings";
import {
  lookupTamilNaduPincode,
  resolveVerifiedLocality,
  verifyPincodeVerificationToken,
} from "@/lib/server/tamil-nadu-pincode";
import { indianPinCodeSchema } from "@/lib/server/validation";
import { normalizeIndianPhone } from "@/lib/whatsapp";

const orderValidateSchema = z.object({
  customer: z.object({
    fullName: z.string().trim().min(2).max(120),
    country: z.string().trim().min(2).max(80),
    streetAddress: z.string().trim().min(5).max(240),
    apartmentOrLandmark: z.string().trim().max(160).optional(),
    city: z.string().trim().min(2).max(100),
    state: z.string().trim().min(2).max(100),
    pinCode: z.string().trim(),
    phone: z.string().trim().min(10).max(20),
  }),
  verifiedPincode: z.string().trim(),
  selectedLocality: z.string().trim().max(120).optional(),
  verificationToken: z.string().trim().min(10),
  commitOrder: z.boolean().optional(),
  items: z
    .array(
      z.object({
        productId: z.string().trim().min(1),
        colorId: z.string().trim().min(1),
        size: z.enum(["S", "M", "L", "XL", "XXL"]),
        quantity: z.number().int().min(1).max(50),
      })
    )
    .min(1),
});

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const parsed = orderValidateSchema.parse(body);

    const parsedPin = indianPinCodeSchema.safeParse(parsed.customer.pinCode);
    if (!parsedPin.success) {
      return errorJson(PINCODE_MESSAGES.invalid, 400, "INVALID_PINCODE");
    }

    const deliveryPin = parsedPin.data;
    const lookup = lookupTamilNaduPincode(deliveryPin);
    if (!lookup.serviceable) {
      return errorJson(
        PINCODE_MESSAGES.unavailable,
        422,
        "PINCODE_NOT_SERVICEABLE"
      );
    }

    if (parsed.verifiedPincode.trim() !== deliveryPin) {
      return errorJson(
        "Please verify your updated delivery PIN code before placing your order.",
        422,
        "PINCODE_VERIFICATION_REQUIRED"
      );
    }

    const validToken = await verifyPincodeVerificationToken(
      parsed.verificationToken,
      deliveryPin
    );
    if (!validToken) {
      return errorJson(
        "PIN code verification has expired or is invalid. Please check your Tamil Nadu PIN code again.",
        422,
        "PINCODE_TOKEN_INVALID"
      );
    }

    if (!normalizeIndianPhone(parsed.customer.phone)) {
      return errorJson(
        "Enter a valid 10-digit Indian mobile number.",
        400,
        "INVALID_PHONE"
      );
    }

    const dbCatalog = await fetchProductsFromDb();
    const catalog =
      dbCatalog.data.length > 0 ? dbCatalog.data : MOCK_PRODUCTS;
    const productMap = new Map(catalog.map((p) => [p.id, p]));

    const pricingItems: { price: number; quantity: number }[] = [];
    for (const line of parsed.items) {
      const product = productMap.get(line.productId);
      if (!product || product.status === "sold_out") {
        return errorJson(
          "One or more items in your bag are no longer available.",
          409,
          "PRODUCT_UNAVAILABLE"
        );
      }
      const stock = getVariantStock(product, line.colorId, line.size);
      if (stock < line.quantity) {
        return errorJson(
          `Insufficient stock for ${product.name} (${line.size}).`,
          409,
          "INSUFFICIENT_STOCK"
        );
      }
      pricingItems.push({ price: product.price, quantity: line.quantity });
    }

    const resolvedLocality = resolveVerifiedLocality(
      lookup,
      parsed.selectedLocality
    );
    const settings = await getStoreSettings();
    const pricing = calculateGuestOrderPricing(pricingItems, {
      pincode: lookup.pincode,
      district: lookup.district,
      isFreeShipping: lookup.isFreeShipping,
      shippingCharge: lookup.shippingCharge,
      freeShippingThresholdINR: settings.freeShippingThresholdINR,
      standardShippingINR: settings.standardShippingINR,
      districtShippingRates: settings.districtShippingRates,
      orderDiscountThresholdINR: settings.orderDiscountThresholdINR,
      orderDiscountPercent: settings.orderDiscountPercent,
      discountActive: isDiscountCurrentlyValid(settings),
    });

    let orderNumber: string | undefined;
    if (parsed.commitOrder && dbCatalog.source === "database") {
      const orderItems = parsed.items.map((line) => {
        const product = productMap.get(line.productId)!;
        const color = product.colors.find((c) => c.id === line.colorId);
        return {
          productId: product.id,
          productName: product.name,
          productSlug: product.slug,
          productSku: product.sku,
          productImage: color?.images?.[0] || product.images[0] || "",
          colorId: line.colorId,
          colorName: color?.name || line.colorId,
          size: line.size,
          quantity: line.quantity,
          unitPrice: product.price,
        };
      });

      const created = await createPendingOrderWithReservations({
        customer: {
          ...parsed.customer,
          phone: normalizeIndianPhone(parsed.customer.phone) || parsed.customer.phone,
        },
        locality: resolvedLocality ?? "",
        pricing: {
          subtotal: pricing.subtotal,
          discount: pricing.discount,
          shippingCharge: pricing.shippingCharge,
          finalTotal: pricing.finalTotal,
        },
        items: orderItems,
      });

      if (!created.ok) {
        return errorJson(created.error, created.status, created.code);
      }
      orderNumber = created.orderNumber;
    }

    return okJson({
      valid: true,
      orderNumber,
      pincode: lookup.pincode,
      state: lookup.state,
      district: lookup.district,
      locality: resolvedLocality,
      isFreeShipping: pricing.isFreeShipping,
      shippingCharge: pricing.shippingCharge,
      discount: pricing.discount,
      pricing,
    });
  } catch (err) {
    return handleApiError(err);
  }
}
