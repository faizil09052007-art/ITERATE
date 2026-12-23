import type { Product, ProductCategory, ProductSize } from "@/types/product";

const inrWholeFormatter = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  minimumFractionDigits: 0,
  maximumFractionDigits: 0,
});

const inrDecimalFormatter = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

export function formatINR(amount: number): string {
  const rounded = Math.round(amount * 100) / 100;
  return Number.isInteger(rounded)
    ? inrWholeFormatter.format(rounded)
    : inrDecimalFormatter.format(rounded);
}

export function getVariantKey(colorId: string, size: ProductSize): string {
  return `${colorId}:${size}`;
}

export function getVariantStock(
  product: Product,
  colorId: string,
  size: ProductSize
): number {
  return product.variantStock[getVariantKey(colorId, size)] ?? 0;
}

export function getColorTotalStock(product: Product, colorId: string): number {
  return product.sizes.reduce(
    (sum, size) => sum + getVariantStock(product, colorId, size),
    0
  );
}

export function getTotalProductStock(product: Product): number {
  return product.colors.reduce(
    (sum, color) => sum + getColorTotalStock(product, color.id),
    0
  );
}

export function isProductAvailable(product: Product): boolean {
  if (product.status === "sold_out") return false;
  return getTotalProductStock(product) > 0;
}

export function isSizeAvailableForColor(
  product: Product,
  colorId: string,
  size: ProductSize
): boolean {
  if (product.status === "sold_out") return false;
  return getVariantStock(product, colorId, size) > 0;
}

export function isSizeAvailableInAnyColor(
  product: Product,
  size: ProductSize
): boolean {
  if (product.status === "sold_out") return false;
  return product.colors.some(
    (color) => getVariantStock(product, color.id, size) > 0
  );
}

export function getCategoryLabel(category: ProductCategory): string {
  switch (category) {
    case "shirts":
      return "Shirts";
    case "pants":
      return "Pants";
    case "t-shirts":
      return "T-Shirts";
  }
}

export const PRODUCT_DISCOUNT_PERCENT = 15;
export const PRODUCT_DISCOUNT_LABEL = "15% OFF";

/**
 * Calculates the original displayed price from the configured selling price:
 * Original Price = Selling Price / 0.85, rounded to the nearest whole rupee.
 */
export function getDisplayOriginalPrice(sellingPrice: number): number {
  if (!Number.isFinite(sellingPrice) || sellingPrice <= 0) return 0;
  return Math.round(sellingPrice / (1 - PRODUCT_DISCOUNT_PERCENT / 100));
}

export function getDiscountPercentage(
  price: number,
  originalPrice?: number
): number | null {
  const effectiveOriginal = originalPrice ?? getDisplayOriginalPrice(price);
  if (!effectiveOriginal || effectiveOriginal <= price) return null;
  return Math.round(((effectiveOriginal - price) / effectiveOriginal) * 100);
}
