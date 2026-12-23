import { z } from "zod";

export const indianPinCodeSchema = z
  .string()
  .trim()
  .regex(/^[1-9][0-9]{5}$/, "Enter a valid 6-digit Indian PIN code.");

export const productListQuerySchema = z.object({
  category: z.enum(["all", "shirts", "pants", "t-shirts"]).default("all"),
  q: z.string().trim().max(80).optional(),
  sizes: z
    .preprocess(
      (value) =>
        typeof value === "string" ? value.split(",").filter(Boolean) : value,
      z.array(z.enum(["S", "M", "L", "XL", "XXL"])).optional()
    ),
  colors: z
    .preprocess(
      (value) =>
        typeof value === "string" ? value.split(",").filter(Boolean) : value,
      z.array(z.string().trim().min(1).max(80)).optional()
    ),
  minPrice: z.coerce.number().int().min(1).max(1000000).optional(),
  maxPrice: z.coerce.number().int().min(1).max(1000000).optional(),
  inStockOnly: z
    .enum(["true", "false"])
    .transform((value) => value === "true"),
  sort: z
    .enum(["featured", "newest", "price-asc", "price-desc"])
    .default("featured"),
});
