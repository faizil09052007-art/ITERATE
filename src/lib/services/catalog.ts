import { MOCK_PRODUCTS } from "@/data/products";
import type { Product, ProductCategory } from "@/types/product";

/**
 * Static Fallback Catalog Service Layer
 * Used by client components when catalog data has not been hydrated from /api/products.
 */

export function getAllProducts(): Product[] {
  return MOCK_PRODUCTS;
}

export function getProductById(id: string): Product | undefined {
  return MOCK_PRODUCTS.find((product) => product.id === id);
}

export function getFeaturedProducts(limit = 8): Product[] {
  const featured = MOCK_PRODUCTS.filter((p) => p.featured);
  const remaining = MOCK_PRODUCTS.filter((p) => !p.featured);
  return [...featured, ...remaining].slice(0, limit);
}

export function searchProducts(query: string): Product[] {
  const normalized = query.trim().toLowerCase();
  if (!normalized) return [];

  return MOCK_PRODUCTS.filter((product) => {
    const haystack = [
      product.name,
      product.subtitle,
      product.category,
      product.description,
      product.fabric,
      ...product.colors.map((c) => c.name),
    ]
      .join(" ")
      .toLowerCase();
    return haystack.includes(normalized);
  });
}

export function getCategoryCounts(): Record<ProductCategory | "all", number> {
  return {
    all: MOCK_PRODUCTS.length,
    shirts: MOCK_PRODUCTS.filter((p) => p.category === "shirts").length,
    pants: MOCK_PRODUCTS.filter((p) => p.category === "pants").length,
    "t-shirts": MOCK_PRODUCTS.filter((p) => p.category === "t-shirts").length,
  };
}
