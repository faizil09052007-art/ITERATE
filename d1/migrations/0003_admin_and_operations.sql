-- ITERATE Cloudflare D1 (SQLite) Schema Extension
-- Adds admin operations, orders, stock reservations, waiting list,
-- homepage banners, and central store/shipping/discount settings.

PRAGMA foreign_keys = ON;

ALTER TABLE products ADD COLUMN display_order INTEGER NOT NULL DEFAULT 0;
ALTER TABLE products ADD COLUMN cost_price INTEGER;
ALTER TABLE products ADD COLUMN published_at TEXT;
ALTER TABLE products ADD COLUMN new_arrival_until TEXT;

CREATE INDEX IF NOT EXISTS idx_products_new_arrival_until
  ON products (new_arrival, new_arrival_until);

CREATE INDEX IF NOT EXISTS idx_products_display_order
  ON products (category_id, display_order);

CREATE TABLE IF NOT EXISTS orders (
  id TEXT PRIMARY KEY,
  order_number TEXT NOT NULL UNIQUE,
  customer_name TEXT NOT NULL,
  customer_phone TEXT NOT NULL,
  country TEXT NOT NULL DEFAULT 'India',
  street_address TEXT NOT NULL,
  apartment_or_landmark TEXT NOT NULL DEFAULT '',
  city TEXT NOT NULL,
  state TEXT NOT NULL,
  pincode TEXT NOT NULL,
  locality TEXT NOT NULL DEFAULT '',
  subtotal REAL NOT NULL,
  discount_amount REAL NOT NULL DEFAULT 0,
  shipping_charge REAL NOT NULL DEFAULT 0,
  final_total REAL NOT NULL,
  status TEXT NOT NULL DEFAULT 'PENDING_CONFIRMATION'
    CHECK (status IN (
      'PENDING_CONFIRMATION',
      'CONFIRMED',
      'PROCESSING',
      'SHIPPED',
      'DELIVERED',
      'REJECTED',
      'CANCELLED'
    )),
  notes TEXT NOT NULL DEFAULT '',
  confirmed_at TEXT,
  rejected_at TEXT,
  cancelled_at TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_orders_status_created
  ON orders (status, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_orders_created_at
  ON orders (created_at DESC);

CREATE INDEX IF NOT EXISTS idx_orders_customer_phone
  ON orders (customer_phone);

CREATE TABLE IF NOT EXISTS order_items (
  id TEXT PRIMARY KEY,
  order_id TEXT NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  product_id TEXT,
  variant_id TEXT,
  product_name TEXT NOT NULL,
  product_slug TEXT NOT NULL DEFAULT '',
  product_sku TEXT NOT NULL DEFAULT '',
  product_image TEXT NOT NULL DEFAULT '',
  color_id TEXT NOT NULL,
  color_name TEXT NOT NULL,
  size TEXT NOT NULL,
  quantity INTEGER NOT NULL CHECK (quantity > 0),
  unit_price REAL NOT NULL,
  line_total REAL NOT NULL,
  created_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_order_items_order_id
  ON order_items (order_id);

CREATE TABLE IF NOT EXISTS stock_reservations (
  id TEXT PRIMARY KEY,
  order_id TEXT NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  product_id TEXT NOT NULL,
  variant_id TEXT NOT NULL REFERENCES product_variants(id) ON DELETE CASCADE,
  color_id TEXT NOT NULL,
  size TEXT NOT NULL,
  quantity INTEGER NOT NULL CHECK (quantity > 0),
  status TEXT NOT NULL DEFAULT 'ACTIVE' CHECK (status IN ('ACTIVE', 'CONSUMED', 'RELEASED')),
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_stock_reservations_variant_status
  ON stock_reservations (variant_id, status);

CREATE INDEX IF NOT EXISTS idx_stock_reservations_order_id
  ON stock_reservations (order_id);

CREATE TABLE IF NOT EXISTS waiting_list_requests (
  id TEXT PRIMARY KEY,
  product_id TEXT NOT NULL,
  variant_id TEXT NOT NULL,
  product_name TEXT NOT NULL,
  product_image TEXT NOT NULL DEFAULT '',
  color_id TEXT NOT NULL,
  color_name TEXT NOT NULL,
  size TEXT NOT NULL,
  quantity INTEGER NOT NULL DEFAULT 1 CHECK (quantity > 0),
  customer_name TEXT NOT NULL,
  customer_phone TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'WAITING_FOR_PRODUCT'
    CHECK (status IN (
      'WAITING_FOR_PRODUCT',
      'AVAILABLE',
      'WAITING_FOR_CUSTOMER',
      'CONVERTED_TO_ORDER',
      'COMPLETED',
      'UNAVAILABLE',
      'EXPIRED'
    )),
  priority_order INTEGER NOT NULL DEFAULT 1,
  notified_at TEXT,
  expires_at TEXT,
  converted_order_id TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_waiting_list_variant_status
  ON waiting_list_requests (variant_id, status, priority_order);

CREATE INDEX IF NOT EXISTS idx_waiting_list_status_expires
  ON waiting_list_requests (status, expires_at);

CREATE TABLE IF NOT EXISTS homepage_banners (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  offer_text TEXT NOT NULL DEFAULT '',
  image_url TEXT NOT NULL,
  link_url TEXT NOT NULL DEFAULT '/shop',
  is_active INTEGER NOT NULL DEFAULT 1 CHECK (is_active IN (0, 1)),
  display_order INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_homepage_banners_active_order
  ON homepage_banners (is_active, display_order);

CREATE TABLE IF NOT EXISTS store_settings (
  id TEXT PRIMARY KEY,
  store_name TEXT NOT NULL,
  tagline TEXT NOT NULL,
  contact_phone TEXT NOT NULL,
  whatsapp_number TEXT NOT NULL,
  instagram_handle TEXT NOT NULL,
  instagram_url TEXT NOT NULL,
  free_shipping_threshold_inr INTEGER NOT NULL DEFAULT 1999,
  standard_shipping_inr INTEGER NOT NULL DEFAULT 49,
  district_shipping_rates_json TEXT NOT NULL DEFAULT '{"CHENNAI":69,"KANNIYAKUMARI":69,"KANYAKUMARI":69,"THIRUVARUR":59,"TIRUVARUR":59}',
  order_discount_threshold_inr INTEGER NOT NULL DEFAULT 2499,
  order_discount_percent INTEGER NOT NULL DEFAULT 5,
  discount_active INTEGER NOT NULL DEFAULT 1 CHECK (discount_active IN (0, 1)),
  discount_valid_from TEXT,
  discount_valid_until TEXT,
  announcement_items_json TEXT NOT NULL DEFAULT '["FREE SHIPPING ON ORDERS ABOVE ₹1,999","GET EXTRA 5% OFF ON ORDERS ABOVE ₹2,499"]',
  updated_at TEXT NOT NULL
);

INSERT OR IGNORE INTO store_settings (
  id,
  store_name,
  tagline,
  contact_phone,
  whatsapp_number,
  instagram_handle,
  instagram_url,
  free_shipping_threshold_inr,
  standard_shipping_inr,
  district_shipping_rates_json,
  order_discount_threshold_inr,
  order_discount_percent,
  discount_active,
  announcement_items_json,
  updated_at
) VALUES (
  'default',
  'THE ITERATE',
  'Measured Menswear. Refined Daily.',
  '+91 7339550013',
  '+91 7339550013',
  '@theiterate.in',
  'https://www.instagram.com/theiterate.in?jplx=MXc2NGNydHltZWJxbA%3D%3D&utm_source=qr',
  1999,
  49,
  '{"CHENNAI":69,"KANNIYAKUMARI":69,"KANYAKUMARI":69,"THIRUVARUR":59,"TIRUVARUR":59}',
  2499,
  5,
  1,
  '["FREE SHIPPING ON ORDERS ABOVE ₹1,999","GET EXTRA 5% OFF ON ORDERS ABOVE ₹2,499"]',
  datetime('now')
);
