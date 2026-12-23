export type ProductCategory = "shirts" | "pants" | "t-shirts";

export type ProductSize = "S" | "M" | "L" | "XL" | "XXL";

export type ProductStatus = "active" | "low_stock" | "sold_out";

export interface ProductColor {
  id: string;
  name: string;
  hex: string;
  images: string[];
}

export interface Product {
  id: string;
  sku: string;
  name: string;
  slug: string;
  subtitle: string;
  description: string;
  category: ProductCategory;
  price: number;
  originalPrice?: number;
  images: string[];
  colors: ProductColor[];
  sizes: ProductSize[];
  /** Variant stock keyed by `${colorId}:${size}` */
  variantStock: Record<string, number>;
  status: ProductStatus;
  featured: boolean;
  newArrival: boolean;
  fabric: string;
  fit: string;
  care: string[];
  details: string[];
  createdAt: string;
}

export type SortOption =
  | "featured"
  | "newest"
  | "price-asc"
  | "price-desc";

export interface ProductFilterState {
  category?: ProductCategory | "all";
  sizes?: ProductSize[];
  colors?: string[];
  minPrice?: number;
  maxPrice?: number;
  inStockOnly?: boolean;
  query?: string;
  sort?: SortOption;
}

export interface CartItem {
  key: string; // `${productId}:${colorId}:${size}`
  productId: string;
  slug: string;
  name: string;
  category: ProductCategory;
  price: number;
  originalPrice?: number;
  colorId: string;
  colorName: string;
  colorHex: string;
  size: ProductSize;
  quantity: number;
  maxStock?: number;
  image: string;
}

export interface PolicyDocument {
  slug: string;
  title: string;
  subtitle: string;
  lastUpdatedLabel: string;
  isPlaceholder: boolean;
  sections: {
    heading: string;
    paragraphs: string[];
  }[];
}
