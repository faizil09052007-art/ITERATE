import React, { Suspense } from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ProductDetailClient } from "@/components/product/ProductDetailClient";
import {
  fetchProductBySlugFromDb,
  fetchProductsFromDb,
} from "@/lib/server/catalog-db";

interface ProductPageProps {
  params: Promise<{ slug: string }>;
}

export async function generateStaticParams() {
  const { data } = await fetchProductsFromDb();
  return data.map((product) => ({
    slug: product.slug,
  }));
}

export async function generateMetadata({
  params,
}: ProductPageProps): Promise<Metadata> {
  const { slug } = await params;
  const dbRes = await fetchProductBySlugFromDb(slug);
  if (!dbRes.data) return { title: "Product Not Found" };
  return { title: dbRes.data.name, description: dbRes.data.subtitle };
}

async function ProductDbLoader({ slug }: { slug: string }) {
  const result = await fetchProductBySlugFromDb(slug);
  if (!result.data) {
    notFound();
  }
  return <ProductDetailClient product={result.data} />;
}

async function ProductPageContent({ params }: ProductPageProps) {
  const { slug } = await params;
  return <ProductDbLoader slug={slug} />;
}

export default function ProductPage({ params }: ProductPageProps) {
  return (
    <Suspense
      fallback={
        <div className="it-container py-12">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
            <div className="lg:col-span-7 aspect-[3/4] it-skeleton" />
            <div className="lg:col-span-5 h-96 it-skeleton" />
          </div>
        </div>
      }
    >
      <ProductPageContent params={params} />
    </Suspense>
  );
}
