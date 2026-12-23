import { hasShiprocketCredentials, serverEnv } from "@/lib/server/env";

const API_BASE = "https://apiv2.shiprocket.in/v1/external";

let cachedToken: { value: string; expiresAt: number } | null = null;

export class ShiprocketError extends Error {
  constructor(
    message: string,
    public readonly status: number = 502
  ) {
    super(message);
    this.name = "ShiprocketError";
  }
}

export function isShiprocketConfigured(): boolean {
  return hasShiprocketCredentials();
}

async function authenticate(): Promise<string> {
  if (!hasShiprocketCredentials()) {
    throw new ShiprocketError("Shiprocket credentials are not configured.", 503);
  }
  if (cachedToken && cachedToken.expiresAt > Date.now()) {
    return cachedToken.value;
  }

  const response = await fetch(`${API_BASE}/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      email: serverEnv.shiprocketEmail,
      password: serverEnv.shiprocketPassword,
    }),
  });
  const data = await response.json().catch(() => null);
  if (!response.ok || typeof data?.token !== "string") {
    throw new ShiprocketError("Shiprocket authentication failed.", 502);
  }

  cachedToken = {
    value: data.token,
    expiresAt: Date.now() + 9 * 24 * 60 * 60 * 1000,
  };
  return data.token;
}

async function apiRequest(
  path: string,
  init: RequestInit
): Promise<Record<string, unknown>> {
  const token = await authenticate();
  const response = await fetch(`${API_BASE}${path}`, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
      ...(init.headers || {}),
    },
  });
  const data = await response.json().catch(() => null);
  if (!response.ok) {
    throw new ShiprocketError(
      typeof data?.message === "string"
        ? data.message
        : `Shiprocket request failed with HTTP ${response.status}.`,
      502
    );
  }
  return data as Record<string, unknown>;
}

export async function checkPincodeServiceability(input: {
  pickupPincode: string;
  deliveryPincode: string;
  cod: boolean;
  weight: number;
}): Promise<Record<string, unknown>> {
  const query = new URLSearchParams({
    pickup_postcode: input.pickupPincode,
    delivery_postcode: input.deliveryPincode,
    cod: input.cod ? "1" : "0",
    weight: String(input.weight),
  });
  return apiRequest(`/courier/serviceability/?${query.toString()}`, {
    method: "GET",
  });
}
