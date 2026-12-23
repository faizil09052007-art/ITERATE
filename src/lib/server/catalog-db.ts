import { MOCK_PRODUCTS } from "@/data/products";
import { isProductAvailable } from "@/lib/format";
import {
  d1QueryAll,
  d1QueryOne,
  isDatabaseConfigured,
  type SqlPrimitive,
} from "@/lib/server/d1";
import type {
  Product,
  ProductCategory,
  ProductColor,
  ProductFilterState,
  ProductSize,
  ProductStatus,
  SortOption,
} from "@/types/product";

interface DbCategoryRow {
  id: string;
  name: string;
  slug: string;
  description: string;
  image_url: string;
  status: string;
  display_order: number;
  product_count?: number;
}

interface DbProductRow {
  id: string;
  sku: string;
  name: string;
  slug: string;
  subtitle: string;
  description: string;
  category_id: string;
  category_slug: string;
  base_price: number;
  original_price: number | null;
  status: "ACTIVE" | "LOW_STOCK" | "SOLD_OUT" | "ARCHIVED";
  featured: number;
  new_arrival: number;
  new_arrival_until?: string | null;
  fabric: string;
  fit: string;
  care_json: string;
  details_json: string;
  created_at: string;
}

interface DbProductImageRow {
  id: string;
  product_id: string;
  image_url: string;
  color_id: string | null;
  display_order: number;
  is_main: number;
}

interface DbProductVariantRow {
  id: string;
  product_id: string;
  size: ProductSize;
  color_id: string;
  color_name: string;
  color_hex: string;
  sku: string;
  stock_quantity: number;
  is_available: number;
}

function parseJsonArray(raw: string | null | undefined): string[] {
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed)
      ? parsed.filter((item): item is string => typeof item === "string")
      : [];
  } catch {
    return [];
  }
}

function mapDbStatus(status: DbProductRow["status"]): ProductStatus {
  switch (status) {
    case "LOW_STOCK":
      return "low_stock";
    case "SOLD_OUT":
    case "ARCHIVED":
      return "sold_out";
    case "ACTIVE":
    default:
      return "active";
  }
}

function mapRowToDto(
  row: DbProductRow,
  images: DbProductImageRow[],
  variants: DbProductVariantRow[]
): Product {
  const sortedImages = [...images].sort(
    (a, b) => a.display_order - b.display_order
  );

  const colorMap = new Map<string, ProductColor>();
  const sizeSet = new Set<ProductSize>();
  const variantStock: Record<string, number> = {};

  for (const variant of variants) {
    const sz = variant.size;
    sizeSet.add(sz);
    variantStock[`${variant.color_id}:${sz}`] = variant.is_available
      ? variant.stock_quantity
      : 0;

    if (!colorMap.has(variant.color_id)) {
      const colorImages = sortedImages
        .filter((img) => img.color_id === variant.color_id)
        .map((img) => img.image_url);
      colorMap.set(variant.color_id, {
        id: variant.color_id,
        name: variant.color_name,
        hex: variant.color_hex,
        images:
          colorImages.length > 0
            ? colorImages
            : sortedImages.map((img) => img.image_url),
      });
    }
  }

  const orderedSizes: ProductSize[] = (
    ["S", "M", "L", "XL", "XXL"] as const
  ).filter((s) => sizeSet.has(s));

  const isNewArrivalActive =
    Boolean(row.new_arrival) &&
    (!row.new_arrival_until || Date.parse(row.new_arrival_until) > Date.now());

  return {
    id: row.id,
    sku: row.sku,
    name: row.name,
    slug: row.slug,
    subtitle: row.subtitle,
    description: row.description,
    category: row.category_slug as ProductCategory,
    price: row.base_price,
    originalPrice: row.original_price ?? undefined,
    images: sortedImages.map((img) => img.image_url),
    colors: Array.from(colorMap.values()),
    sizes: orderedSizes.length > 0 ? orderedSizes : ["S", "M", "L", "XL", "XXL"],
    variantStock,
    status: mapDbStatus(row.status),
    featured: Boolean(row.featured),
    newArrival: isNewArrivalActive,
    fabric: row.fabric,
    fit: row.fit,
    care: parseJsonArray(row.care_json),
    details: parseJsonArray(row.details_json),
    createdAt: row.created_at,
  };
}

async function hydrateProducts(rows: DbProductRow[]): Promise<Product[]> {
  if (rows.length === 0) return [];
  const placeholders = rows.map(() => "?").join(", ");
  const ids: SqlPrimitive[] = rows.map((r) => r.id);

  const [images, variants, reservations] = await Promise.all([
    d1QueryAll<DbProductImageRow>(
      `SELECT id, product_id, image_url, color_id, display_order, is_main
       FROM product_images
       WHERE product_id IN (${placeholders})
       ORDER BY display_order ASC`,
      ids
    ),
    d1QueryAll<DbProductVariantRow>(
      `SELECT id, product_id, size, color_id, color_name, color_hex, sku, stock_quantity, is_available
       FROM product_variants
       WHERE product_id IN (${placeholders})`,
      ids
    ),
    d1QueryAll<{ variant_id: string; reserved: number }>(
      `SELECT variant_id, COALESCE(SUM(quantity), 0) AS reserved
       FROM stock_reservations
       WHERE product_id IN (${placeholders}) AND status = 'ACTIVE'
       GROUP BY variant_id`,
      ids
    ).catch(() => []),
  ]);

  const reservedByVariant = new Map<string, number>();
  for (const r of reservations) {
    reservedByVariant.set(r.variant_id, Number(r.reserved ?? 0));
  }

  const imagesByProduct = new Map<string, DbProductImageRow[]>();
  for (const img of images) {
    const list = imagesByProduct.get(img.product_id) ?? [];
    list.push(img);
    imagesByProduct.set(img.product_id, list);
  }

  const variantsByProduct = new Map<string, DbProductVariantRow[]>();
  for (const variant of variants) {
    const reserved = reservedByVariant.get(variant.id) ?? 0;
    const adjusted = {
      ...variant,
      stock_quantity: Math.max(0, Number(variant.stock_quantity) - reserved),
    };
    const list = variantsByProduct.get(variant.product_id) ?? [];
    list.push(adjusted);
    variantsByProduct.set(variant.product_id, list);
  }

  return rows.map((row) =>
    mapRowToDto(
      row,
      imagesByProduct.get(row.id) ?? [],
      variantsByProduct.get(row.id) ?? []
    )
  );
}

export interface CatalogQueryResult<T> {
  source: "database" | "unconfigured_preview";
  data: T;
}

export async function fetchCategoriesFromDb() {
  if (!(await isDatabaseConfigured())) {
    return {
      source: "unconfigured_preview" as const,
      data: [
        { slug: "shirts", name: "Shirts" },
        { slug: "pants", name: "Pants" },
        { slug: "t-shirts", name: "T-Shirts" },
      ],
    };
  }

  const rows = await d1QueryAll<DbCategoryRow>(
    `SELECT c.id, c.name, c.slug, c.description, c.image_url, c.status, c.display_order,
            COUNT(p.id) AS product_count
     FROM categories c
     LEFT JOIN products p ON p.category_id = c.id AND p.status != 'ARCHIVED'
     WHERE c.status = 'ACTIVE'
     GROUP BY c.id
     ORDER BY c.display_order ASC`
  );

  return {
    source: "database" as const,
    data: rows.map((row) => ({
      id: row.id,
      name: row.name,
      slug: row.slug,
      description: row.description,
      imageUrl: row.image_url,
      status: row.status,
      displayOrder: row.display_order,
      _count: { products: Number(row.product_count ?? 0) },
    })),
  };
}

export async function fetchProductsFromDb(
  filters: ProductFilterState = {}
): Promise<CatalogQueryResult<Product[]>> {
  if (!(await isDatabaseConfigured())) {
    let fallback = [...MOCK_PRODUCTS];
    if (filters.category && filters.category !== "all") {
      fallback = fallback.filter((p) => p.category === filters.category);
    }
    if (filters.query?.trim()) {
      const q = filters.query.trim().toLowerCase();
      fallback = fallback.filter((p) =>
        [p.name, p.subtitle, p.category, p.fabric, ...p.colors.map((c) => c.name)]
          .join(" ")
          .toLowerCase()
          .includes(q)
      );
    }
    if (filters.sizes?.length) {
      fallback = fallback.filter((p) =>
        filters.sizes!.some((s) =>
          p.colors.some((c) => (p.variantStock[`${c.id}:${s}`] ?? 0) > 0)
        )
      );
    }
    if (filters.colors?.length) {
      fallback = fallback.filter((p) =>
        p.colors.some((c) => filters.colors!.includes(c.id))
      );
    }
    if (typeof filters.minPrice === "number") {
      fallback = fallback.filter((p) => p.price >= filters.minPrice!);
    }
    if (typeof filters.maxPrice === "number") {
      fallback = fallback.filter((p) => p.price <= filters.maxPrice!);
    }
    if (filters.inStockOnly) {
      fallback = fallback.filter((p) => isProductAvailable(p));
    }
    return { source: "unconfigured_preview", data: fallback };
  }

  const conditions: string[] = ["p.status != 'ARCHIVED'", "c.status = 'ACTIVE'"];
  const params: SqlPrimitive[] = [];

  if (filters.category && filters.category !== "all") {
    conditions.push("c.slug = ?");
    params.push(filters.category);
  }

  if (filters.query?.trim()) {
    const like = `%${filters.query.trim().toLowerCase()}%`;
    conditions.push(
      `(LOWER(p.name) LIKE ? OR LOWER(p.subtitle) LIKE ? OR LOWER(p.description) LIKE ? OR LOWER(p.fabric) LIKE ? OR LOWER(c.name) LIKE ?)`
    );
    params.push(like, like, like, like, like);
  }

  if (typeof filters.minPrice === "number") {
    conditions.push("p.base_price >= ?");
    params.push(filters.minPrice);
  }
  if (typeof filters.maxPrice === "number") {
    conditions.push("p.base_price <= ?");
    params.push(filters.maxPrice);
  }

  if (filters.sizes?.length || filters.colors?.length || filters.inStockOnly) {
    const variantConds: string[] = ["v.product_id = p.id"];
    if (filters.sizes?.length) {
      const sizePlaceholders = filters.sizes.map(() => "?").join(", ");
      variantConds.push(`v.size IN (${sizePlaceholders})`);
      variantConds.push("v.stock_quantity > 0");
      params.push(...filters.sizes);
    }
    if (filters.colors?.length) {
      const colorPlaceholders = filters.colors.map(() => "?").join(", ");
      variantConds.push(`v.color_id IN (${colorPlaceholders})`);
      params.push(...filters.colors);
    }
    if (filters.inStockOnly) {
      variantConds.push("v.stock_quantity > 0");
      variantConds.push("v.is_available = 1");
    }
    conditions.push(
      `EXISTS (SELECT 1 FROM product_variants v WHERE ${variantConds.join(" AND ")})`
    );
  }

  const sort: SortOption = filters.sort ?? "featured";
  const orderSql =
    sort === "newest"
      ? "p.created_at DESC"
      : sort === "price-asc"
      ? "p.base_price ASC"
      : sort === "price-desc"
      ? "p.base_price DESC"
      : "p.featured DESC, p.created_at DESC";

  const rows = await d1QueryAll<DbProductRow>(
    `SELECT p.id, p.sku, p.name, p.slug, p.subtitle, p.description, p.category_id,
            c.slug AS category_slug, p.base_price, p.original_price, p.status,
            p.featured, p.new_arrival, p.new_arrival_until, p.fabric, p.fit, p.care_json, p.details_json,
            p.created_at
     FROM products p
     INNER JOIN categories c ON c.id = p.category_id
     WHERE ${conditions.join(" AND ")}
     ORDER BY ${orderSql}`,
    params
  );

  return {
    source: "database",
    data: await hydrateProducts(rows),
  };
}

export async function fetchProductBySlugFromDb(
  slug: string
): Promise<CatalogQueryResult<Product | null>> {
  if (!(await isDatabaseConfigured())) {
    const found = MOCK_PRODUCTS.find((p) => p.slug === slug) ?? null;
    return { source: "unconfigured_preview", data: found };
  }

  const row = await d1QueryOne<DbProductRow>(
    `SELECT p.id, p.sku, p.name, p.slug, p.subtitle, p.description, p.category_id,
            c.slug AS category_slug, p.base_price, p.original_price, p.status,
            p.featured, p.new_arrival, p.new_arrival_until, p.fabric, p.fit, p.care_json, p.details_json,
            p.created_at
     FROM products p
     INNER JOIN categories c ON c.id = p.category_id
     WHERE p.slug = ? AND p.status != 'ARCHIVED' AND c.status = 'ACTIVE'`,
    [slug]
  );

  if (!row) {
    return { source: "database", data: null };
  }

  const [mapped] = await hydrateProducts([row]);
  return { source: "database", data: mapped ?? null };
}

export async function fetchRelatedProductsFromDb(
  product: Product,
  limit = 4
): Promise<Product[]> {
  if (!(await isDatabaseConfigured())) {
    const same = MOCK_PRODUCTS.filter(
      (p) => p.slug !== product.slug && p.category === product.category
    );
    const other = MOCK_PRODUCTS.filter(
      (p) => p.slug !== product.slug && p.category !== product.category
    );
    return [...same, ...other].slice(0, limit);
  }

  const rows = await d1QueryAll<DbProductRow>(
    `SELECT p.id, p.sku, p.name, p.slug, p.subtitle, p.description, p.category_id,
            c.slug AS category_slug, p.base_price, p.original_price, p.status,
            p.featured, p.new_arrival, p.new_arrival_until, p.fabric, p.fit, p.care_json, p.details_json,
            p.created_at
     FROM products p
     INNER JOIN categories c ON c.id = p.category_id
     WHERE p.slug != ? AND p.status != 'ARCHIVED' AND c.status = 'ACTIVE'
     ORDER BY p.featured DESC, p.created_at DESC
     LIMIT 12`,
    [product.slug]
  );

  const mapped = await hydrateProducts(rows);
  const sameCat = mapped.filter((p) => p.category === product.category);
  const others = mapped.filter((p) => p.category !== product.category);
  return [...sameCat, ...others].slice(0, limit);
}
