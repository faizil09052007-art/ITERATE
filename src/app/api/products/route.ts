import {
  fetchProductsFromDb,
} from "@/lib/server/catalog-db";
import { handleApiError, okJson } from "@/lib/server/http";
import { productListQuerySchema } from "@/lib/server/validation";

export async function GET(request: Request) {
  try {
    const url = new URL(request.url);
    const query = productListQuerySchema.parse({
      category: url.searchParams.get("category") ?? "all",
      q: url.searchParams.get("q") ?? undefined,
      sizes: url.searchParams.get("sizes") ?? undefined,
      colors: url.searchParams.get("colors") ?? undefined,
      minPrice: url.searchParams.get("minPrice") ?? undefined,
      maxPrice: url.searchParams.get("maxPrice") ?? undefined,
      inStockOnly: url.searchParams.get("inStockOnly") ?? "false",
      sort: url.searchParams.get("sort") ?? "featured",
    });

    const result = await fetchProductsFromDb({
      category: query.category,
      query: query.q,
      sizes: query.sizes,
      colors: query.colors,
      minPrice: query.minPrice,
      maxPrice: query.maxPrice,
      inStockOnly: query.inStockOnly,
      sort: query.sort,
    });

    return okJson(
      {
        source: result.source,
        products: result.data,
        total: result.data.length,
      },
      200,
      { "Cache-Control": "no-store, max-age=0" }
    );
  } catch (err) {
    return handleApiError(err);
  }
}
