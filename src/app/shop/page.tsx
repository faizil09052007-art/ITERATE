import React, { Suspense } from "react";
import type { Metadata } from "next";
import { ShopCatalogClient } from "@/components/shop/ShopCatalogClient";
import { fetchProductsFromDb } from "@/lib/server/catalog-db";

export const metadata: Metadata = {
  title: "Shop Menswear",
  description:
    "Browse THE ITERATE tailored shirts, double-pleated trousers, and refined everyday tees.",
};

async function ShopCatalogLoader() {
  const { source, data } = await fetchProductsFromDb();
  return <ShopCatalogClient initialProducts={data} catalogSource={source} />;
}

export default function ShopPage() {
  return (
    <Suspense
      fallback={
        <div className="it-container py-14 sm:py-16">
          <div className="h-12 w-56 it-skeleton mb-8" />
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-6">
            {Array.from({ length: 8 }).map((_, i) => (
              <div key={i} className="aspect-[3/4] it-skeleton" />
            ))}
          </div>
        </div>
      }
    >
      <ShopCatalogLoader />
    </Suspense>
  );
}
