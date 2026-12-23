import {
  fetchProductBySlugFromDb,
  fetchRelatedProductsFromDb,
} from "@/lib/server/catalog-db";
import { errorJson, handleApiError, okJson } from "@/lib/server/http";

interface RouteContext {
  params: Promise<{ slug: string }>;
}

export async function GET(_request: Request, context: RouteContext) {
  try {
    const { slug } = await context.params;
    const result = await fetchProductBySlugFromDb(slug);
    if (!result.data) {
      return errorJson("Product not found.", 404, "NOT_FOUND");
    }
    const related = await fetchRelatedProductsFromDb(result.data, 4);
    return okJson({
      source: result.source,
      product: result.data,
      related,
    });
  } catch (err) {
    return handleApiError(err);
  }
}
