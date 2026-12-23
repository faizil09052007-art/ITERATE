import { handleApiError, okJson } from "@/lib/server/http";
import {
  getStoreSettings,
  isDiscountCurrentlyValid,
  listHomepageBanners,
} from "@/lib/server/store-settings";

export async function GET() {
  try {
    const [settings, banners] = await Promise.all([
      getStoreSettings(),
      listHomepageBanners(true),
    ]);

    return okJson(
      {
        storeName: settings.storeName,
        tagline: settings.tagline,
        contactPhone: settings.contactPhone,
        whatsappNumber: settings.whatsappNumber,
        instagramHandle: settings.instagramHandle,
        instagramUrl: settings.instagramUrl,
        freeShippingThresholdINR: settings.freeShippingThresholdINR,
        standardShippingINR: settings.standardShippingINR,
        districtShippingRates: settings.districtShippingRates,
        orderDiscountThresholdINR: settings.orderDiscountThresholdINR,
        orderDiscountPercent: isDiscountCurrentlyValid(settings)
          ? settings.orderDiscountPercent
          : 0,
        discountActive: isDiscountCurrentlyValid(settings),
        announcements: settings.announcements,
        banners,
      },
      200,
      { "Cache-Control": "no-store, max-age=0" }
    );
  } catch (err) {
    return handleApiError(err);
  }
}
