import React, { Suspense } from "react";
import type { Metadata } from "next";
import { SearchPageClient } from "@/components/search/SearchPageClient";
import { fetchProductsFromDb } from "@/lib/server/catalog-db";

export const metadata: Metadata = {
  title: "Search Catalog",
  description:
    "Search THE ITERATE shirts, pleated trousers, and heavyweight Supima t-shirts.",
};

async function SearchLoader() {
  const { source, data } = await fetchProductsFromDb();
  return (
    <SearchPageClient initialProducts={data} catalogSource={source} />
  );
}

export default function SearchPage() {
  return (
    <Suspense
      fallback={
        <div className="it-container py-16">
          <div className="h-12 max-w-xl mx-auto it-skeleton" />
        </div>
      }
    >
      <SearchLoader />
    </Suspense>
  );
}
