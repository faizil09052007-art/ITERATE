import { connection } from "next/server";
import { checkD1Health } from "@/lib/server/d1";
import { serverEnv } from "@/lib/server/env";
import { okJson } from "@/lib/server/http";

export async function GET() {
  await connection();
  const health = await checkD1Health();

  return okJson({
    mode: "guest-whatsapp-order",
    databaseProvider: health.driver,
    databaseConfigured: health.databaseConfigured,
    databaseConnected: health.databaseConnected,
    orderConfirmation: {
      whatsapp: true,
      codSelection: false,
      onlinePayment: false,
    },
    rules: {
      discountPercent: 15,
      standardShippingINR: serverEnv.standardShippingINR,
      freeShippingThresholdINR: 1999,
      orderDiscountThresholdINR: 2499,
      orderDiscountPercent: 5,
    },
  });
}
