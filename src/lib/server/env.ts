import { getCloudflareContext } from "@opennextjs/cloudflare";

function readEnvVar(name: string): string | undefined {
  try {
    const ctx = getCloudflareContext();
    const envRecord = ctx?.env as unknown as Record<string, unknown> | undefined;
    const cfValue = envRecord?.[name];
    if (typeof cfValue === "string" && cfValue.trim()) {
      return cfValue.trim();
    }
  } catch {
    // Outside Cloudflare request context; fall back to process.env
  }
  const val = process.env[name]?.trim();
  return val ? val : undefined;
}

export const serverEnv = {
  get appUrl(): string {
    return readEnvVar("NEXT_PUBLIC_APP_URL") || "http://localhost:3000";
  },
  get standardShippingINR(): number {
    return 49;
  },
  get trustedProxy(): boolean {
    return readEnvVar("TRUST_PROXY")?.toLowerCase() === "true";
  },
  get trustedProxyIps(): string[] {
    return (readEnvVar("TRUSTED_PROXY_IPS") || "")
      .split(",")
      .map((value) => value.trim())
      .filter(Boolean);
  },
  get shiprocketEmail(): string | undefined {
    return readEnvVar("SHIPROCKET_EMAIL");
  },
  get shiprocketPassword(): string | undefined {
    return readEnvVar("SHIPROCKET_PASSWORD");
  },
  get shiprocketPickupPincode(): string | undefined {
    return readEnvVar("SHIPROCKET_PICKUP_PINCODE");
  },
};

export function hasShiprocketCredentials(): boolean {
  return Boolean(serverEnv.shiprocketEmail && serverEnv.shiprocketPassword);
}
