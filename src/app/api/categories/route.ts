import { connection } from "next/server";
import { fetchCategoriesFromDb } from "@/lib/server/catalog-db";
import { handleApiError, okJson } from "@/lib/server/http";

export async function GET() {
  try {
    await connection();
    const result = await fetchCategoriesFromDb();
    return okJson(
      {
        source: result.source,
        categories: result.data,
      },
      200,
      { "Cache-Control": "no-store, max-age=0" }
    );
  } catch (err) {
    return handleApiError(err);
  }
}
