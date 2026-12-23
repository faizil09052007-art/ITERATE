import { SITE_CONFIG } from "@/config/site";
import {
  d1Execute,
  d1QueryAll,
  d1QueryOne,
  isDatabaseConfigured,
} from "@/lib/server/d1";

export interface StoreSettingsRecord {
  storeName: string;
  tagline: string;
  contactPhone: string;
  whatsappNumber: string;
  instagramHandle: string;
  instagramUrl: string;
  freeShippingThresholdINR: number;
  standardShippingINR: number;
  districtShippingRates: Record<string, number>;
  orderDiscountThresholdINR: number;
  orderDiscountPercent: number;
  discountActive: boolean;
  discountValidFrom: string | null;
  discountValidUntil: string | null;
  announcements: string[];
  updatedAt: string;
}

export interface HomepageBannerRecord {
  id: string;
  title: string;
  description: string;
  offerText: string;
  imageUrl: string;
  linkUrl: string;
  isActive: boolean;
  displayOrder: number;
  createdAt: string;
  updatedAt: string;
}

export const DEFAULT_STORE_SETTINGS: StoreSettingsRecord = {
  storeName: SITE_CONFIG.brand.name,
  tagline: SITE_CONFIG.brand.tagline,
  contactPhone: SITE_CONFIG.contact.phone,
  whatsappNumber: SITE_CONFIG.contact.whatsappNumber,
  instagramHandle: SITE_CONFIG.contact.instagramHandle,
  instagramUrl: SITE_CONFIG.contact.instagramHref,
  freeShippingThresholdINR: SITE_CONFIG.brand.freeShippingThresholdINR,
  standardShippingINR: SITE_CONFIG.brand.standardShippingINR,
  districtShippingRates: { ...SITE_CONFIG.brand.districtShippingRatesINR },
  orderDiscountThresholdINR: SITE_CONFIG.brand.orderDiscountThresholdINR,
  orderDiscountPercent: SITE_CONFIG.brand.orderDiscountPercent,
  discountActive: true,
  discountValidFrom: null,
  discountValidUntil: null,
  announcements: [...SITE_CONFIG.announcements],
  updatedAt: new Date(0).toISOString(),
};

function parseJsonRecord(raw: string | null | undefined): Record<string, number> {
  if (!raw) return { ...DEFAULT_STORE_SETTINGS.districtShippingRates };
  try {
    const parsed = JSON.parse(raw) as Record<string, unknown>;
    const out: Record<string, number> = {};
    for (const [k, v] of Object.entries(parsed)) {
      if (typeof v === "number" && Number.isFinite(v) && v >= 0) {
        out[k.toUpperCase()] = Math.round(v);
      }
    }
    return Object.keys(out).length > 0
      ? out
      : { ...DEFAULT_STORE_SETTINGS.districtShippingRates };
  } catch {
    return { ...DEFAULT_STORE_SETTINGS.districtShippingRates };
  }
}

function parseJsonStringArray(raw: string | null | undefined): string[] {
  if (!raw) return [...DEFAULT_STORE_SETTINGS.announcements];
  try {
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      const items = parsed.filter(
        (v): v is string => typeof v === "string" && v.trim().length > 0
      );
      if (items.length > 0) return items;
    }
  } catch {
    // fallback
  }
  return [...DEFAULT_STORE_SETTINGS.announcements];
}

export function isDiscountCurrentlyValid(
  settings: StoreSettingsRecord,
  nowMs = Date.now()
): boolean {
  if (!settings.discountActive || settings.orderDiscountPercent <= 0) {
    return false;
  }
  if (settings.discountValidFrom) {
    const fromMs = Date.parse(settings.discountValidFrom);
    if (Number.isFinite(fromMs) && nowMs < fromMs) return false;
  }
  if (settings.discountValidUntil) {
    const untilMs = Date.parse(settings.discountValidUntil);
    if (Number.isFinite(untilMs) && nowMs > untilMs) return false;
  }
  return true;
}

export async function getStoreSettings(): Promise<StoreSettingsRecord> {
  try {
    if (!(await isDatabaseConfigured())) {
      return DEFAULT_STORE_SETTINGS;
    }
    const row = await d1QueryOne<{
      store_name: string;
      tagline: string;
      contact_phone: string;
      whatsapp_number: string;
      instagram_handle: string;
      instagram_url: string;
      free_shipping_threshold_inr: number;
      standard_shipping_inr: number;
      district_shipping_rates_json: string;
      order_discount_threshold_inr: number;
      order_discount_percent: number;
      discount_active: number;
      discount_valid_from: string | null;
      discount_valid_until: string | null;
      announcement_items_json: string;
      updated_at: string;
    }>("SELECT * FROM store_settings WHERE id = 'default'");

    if (!row) return DEFAULT_STORE_SETTINGS;

    return {
      storeName: row.store_name || DEFAULT_STORE_SETTINGS.storeName,
      tagline: row.tagline || DEFAULT_STORE_SETTINGS.tagline,
      contactPhone: row.contact_phone || DEFAULT_STORE_SETTINGS.contactPhone,
      whatsappNumber:
        row.whatsapp_number || DEFAULT_STORE_SETTINGS.whatsappNumber,
      instagramHandle:
        row.instagram_handle || DEFAULT_STORE_SETTINGS.instagramHandle,
      instagramUrl: row.instagram_url || DEFAULT_STORE_SETTINGS.instagramUrl,
      freeShippingThresholdINR: Number(row.free_shipping_threshold_inr),
      standardShippingINR: Number(row.standard_shipping_inr),
      districtShippingRates: parseJsonRecord(row.district_shipping_rates_json),
      orderDiscountThresholdINR: Number(row.order_discount_threshold_inr),
      orderDiscountPercent: Number(row.order_discount_percent),
      discountActive: Boolean(row.discount_active),
      discountValidFrom: row.discount_valid_from ?? null,
      discountValidUntil: row.discount_valid_until ?? null,
      announcements: parseJsonStringArray(row.announcement_items_json),
      updatedAt: row.updated_at,
    };
  } catch {
    return DEFAULT_STORE_SETTINGS;
  }
}

export async function updateStoreSettings(
  patch: Partial<Omit<StoreSettingsRecord, "updatedAt">>
): Promise<StoreSettingsRecord> {
  const current = await getStoreSettings();
  const next: StoreSettingsRecord = {
    ...current,
    ...patch,
    districtShippingRates:
      patch.districtShippingRates ?? current.districtShippingRates,
    announcements: patch.announcements ?? current.announcements,
    updatedAt: new Date().toISOString(),
  };

  await d1Execute(
    `INSERT INTO store_settings (
      id, store_name, tagline, contact_phone, whatsapp_number,
      instagram_handle, instagram_url, free_shipping_threshold_inr,
      standard_shipping_inr, district_shipping_rates_json,
      order_discount_threshold_inr, order_discount_percent, discount_active,
      discount_valid_from, discount_valid_until, announcement_items_json, updated_at
    ) VALUES ('default', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    ON CONFLICT(id) DO UPDATE SET
      store_name = excluded.store_name,
      tagline = excluded.tagline,
      contact_phone = excluded.contact_phone,
      whatsapp_number = excluded.whatsapp_number,
      instagram_handle = excluded.instagram_handle,
      instagram_url = excluded.instagram_url,
      free_shipping_threshold_inr = excluded.free_shipping_threshold_inr,
      standard_shipping_inr = excluded.standard_shipping_inr,
      district_shipping_rates_json = excluded.district_shipping_rates_json,
      order_discount_threshold_inr = excluded.order_discount_threshold_inr,
      order_discount_percent = excluded.order_discount_percent,
      discount_active = excluded.discount_active,
      discount_valid_from = excluded.discount_valid_from,
      discount_valid_until = excluded.discount_valid_until,
      announcement_items_json = excluded.announcement_items_json,
      updated_at = excluded.updated_at`,
    [
      next.storeName,
      next.tagline,
      next.contactPhone,
      next.whatsappNumber,
      next.instagramHandle,
      next.instagramUrl,
      next.freeShippingThresholdINR,
      next.standardShippingINR,
      JSON.stringify(next.districtShippingRates),
      next.orderDiscountThresholdINR,
      next.orderDiscountPercent,
      next.discountActive ? 1 : 0,
      next.discountValidFrom,
      next.discountValidUntil,
      JSON.stringify(next.announcements),
      next.updatedAt,
    ]
  );

  return next;
}

export async function listHomepageBanners(
  activeOnly = false
): Promise<HomepageBannerRecord[]> {
  try {
    if (!(await isDatabaseConfigured())) return [];
    const where = activeOnly ? "WHERE is_active = 1" : "";
    const rows = await d1QueryAll<{
      id: string;
      title: string;
      description: string;
      offer_text: string;
      image_url: string;
      link_url: string;
      is_active: number;
      display_order: number;
      created_at: string;
      updated_at: string;
    }>(
      `SELECT * FROM homepage_banners ${where} ORDER BY display_order ASC, updated_at DESC`
    );
    return rows.map((row) => ({
      id: row.id,
      title: row.title,
      description: row.description,
      offerText: row.offer_text,
      imageUrl: row.image_url,
      linkUrl: row.link_url,
      isActive: Boolean(row.is_active),
      displayOrder: Number(row.display_order),
      createdAt: row.created_at,
      updatedAt: row.updated_at,
    }));
  } catch {
    return [];
  }
}
