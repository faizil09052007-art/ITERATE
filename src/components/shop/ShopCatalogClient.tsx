"use client";

import React, { useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Ruler } from "lucide-react";
import { ProductCard } from "@/components/product/ProductCard";
import {
  SizeGuideModal,
  type SizeGuideTab,
} from "@/components/product/SizeGuideModal";
import { useStore } from "@/context/StoreProvider";
import { getCategoryCounts } from "@/lib/services/catalog";
import type { Product, ProductCategory } from "@/types/product";

const CATEGORY_TABS: { value: ProductCategory | "all"; label: string }[] = [
  { value: "all", label: "All" },
  { value: "shirts", label: "Shirts" },
  { value: "pants", label: "Pants" },
  { value: "t-shirts", label: "T-Shirts" },
];

export function ShopCatalogClient({
  initialProducts,
  catalogSource = "unconfigured_preview",
}: {
  initialProducts?: Product[];
  catalogSource?: "database" | "unconfigured_preview";
}) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { catalogProducts } = useStore();
  const [sizeGuideOpen, setSizeGuideOpen] = useState(false);

  const sourceProducts = useMemo(
    () => (catalogProducts.length > 0 ? catalogProducts : (initialProducts ?? [])),
    [catalogProducts, initialProducts]
  );

  const categoryCounts = useMemo(() => {
    if (sourceProducts.length === 0) {
      return catalogSource === "unconfigured_preview"
        ? getCategoryCounts()
        : { all: 0, shirts: 0, pants: 0, "t-shirts": 0 };
    }
    return {
      all: sourceProducts.length,
      shirts: sourceProducts.filter((p) => p.category === "shirts").length,
      pants: sourceProducts.filter((p) => p.category === "pants").length,
      "t-shirts": sourceProducts.filter((p) => p.category === "t-shirts").length,
    };
  }, [catalogSource, sourceProducts]);

  const urlCategory = (searchParams.get("category") ?? "all") as
    | ProductCategory
    | "all";
  const urlQuery = searchParams.get("q") ?? "";

  const category: ProductCategory | "all" = [
    "all",
    "shirts",
    "pants",
    "t-shirts",
  ].includes(urlCategory)
    ? urlCategory
    : "all";

  const handleCategoryChange = (nextCategory: ProductCategory | "all") => {
    const params = new URLSearchParams(searchParams.toString());
    if (nextCategory === "all") {
      params.delete("category");
    } else {
      params.set("category", nextCategory);
    }
    const qs = params.toString();
    router.replace(qs ? `/shop?${qs}` : "/shop", { scroll: false });
  };

  const visibleProducts = useMemo(() => {
    let results = [...sourceProducts];
    if (category !== "all") {
      results = results.filter((p) => p.category === category);
    }
    if (urlQuery.trim()) {
      const q = urlQuery.trim().toLowerCase();
      results = results.filter((p) =>
        [p.name, p.subtitle, p.category, p.fabric, ...p.colors.map((c) => c.name)]
          .join(" ")
          .toLowerCase()
          .includes(q)
      );
    }
    results.sort((a, b) => {
      if (a.featured !== b.featured) return a.featured ? -1 : 1;
      return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
    });
    return results;
  }, [sourceProducts, category, urlQuery]);

  const initialGuideTab: SizeGuideTab =
    category === "pants"
      ? "pant"
      : category === "t-shirts"
      ? "tshirt"
      : "shirt";

  return (
    <div className="it-container py-6 sm:py-14">
      {/* Editorial Page Header */}
      <div className="mb-5 sm:mb-8">
        <p className="it-eyebrow mb-1.5">Collection</p>
        <h1 className="it-heading text-3xl sm:text-5xl lg:text-6xl">
          {category === "all"
            ? "All Menswear"
            : CATEGORY_TABS.find((t) => t.value === category)?.label ?? "Shop"}
        </h1>
        <p className="text-xs sm:text-sm text-[var(--iterate-ink-muted)] mt-2 sm:mt-3 max-w-xl leading-relaxed">
          Tailored shirts, relaxed trousers, and refined everyday tees crafted
          for lasting comfort.
        </p>
      </div>

      {/* Compact Single-Row Collection Navigation: All | Shirts | Pants | T-Shirts | Size Guide */}
      <nav
        aria-label="Product collections and size guide"
        className="pb-4 sm:pb-5 mb-6 sm:mb-8 border-b border-[var(--iterate-border)]"
      >
        <div className="flex items-center gap-1 sm:gap-2 overflow-x-auto no-scrollbar py-0.5">
          {CATEGORY_TABS.map((tab) => {
            const active = category === tab.value;
            return (
              <button
                key={tab.value}
                type="button"
                aria-pressed={active}
                onClick={() => handleCategoryChange(tab.value)}
                className={`shrink-0 inline-flex items-center justify-center px-2.5 sm:px-4 min-h-9 sm:min-h-10 rounded-full text-[10px] sm:text-[11px] font-semibold tracking-[0.06em] sm:tracking-[0.14em] uppercase border backdrop-blur-md transition-all whitespace-nowrap cursor-pointer ${
                  active
                    ? "bg-[var(--iterate-charcoal)]/90 text-[var(--iterate-sand)] border-[rgb(232_210_181/0.28)] shadow-[inset_0_1px_1px_rgba(255,255,255,0.28),0_4px_12px_rgba(37,35,33,0.16)]"
                    : "bg-[rgb(251_247_241/0.68)] text-[var(--iterate-ink-muted)] border-[var(--iterate-border-strong)] shadow-[inset_0_1px_0_rgba(255,255,255,0.6),0_2px_6px_rgba(37,35,33,0.06)] hover:border-[var(--iterate-charcoal)] hover:text-[var(--iterate-ink)]"
                }`}
              >
                <span>{tab.label}</span>
                <span className="hidden sm:inline">&nbsp;({categoryCounts[tab.value]})</span>
              </button>
            );
          })}

          <span
            className="h-5 w-px bg-[var(--iterate-border-strong)] mx-0.5 sm:mx-1.5 shrink-0"
            aria-hidden="true"
          />

          <button
            type="button"
            onClick={() => setSizeGuideOpen(true)}
            className="shrink-0 inline-flex items-center gap-1 sm:gap-1.5 px-2 sm:px-3.5 min-h-9 sm:min-h-10 rounded-full text-[10px] sm:text-[11px] font-semibold tracking-[0.06em] sm:tracking-[0.14em] uppercase text-[var(--iterate-burgundy)] bg-[rgb(238_223_211/0.45)] hover:bg-[var(--iterate-burgundy-soft)] border border-[rgb(89_9_7/0.22)] backdrop-blur-md shadow-[inset_0_1px_0_rgba(255,255,255,0.55),0_2px_8px_rgba(89,9,7,0.08)] transition-all whitespace-nowrap cursor-pointer"
          >
            <Ruler className="w-3 h-3 sm:w-3.5 sm:h-3.5" />
            <span>Size Guide</span>
          </button>
        </div>
      </nav>

      {/* Product Grid */}
      {visibleProducts.length === 0 ? (
        <div className="border border-[var(--iterate-border)] bg-[var(--iterate-surface)] p-12 sm:p-16 text-center">
          <p className="it-heading text-3xl sm:text-4xl">No garments found</p>
          <p className="text-xs sm:text-sm text-[var(--iterate-ink-muted)] mt-3 max-w-md mx-auto">
            View all categories to explore the full collection.
          </p>
          <button
            type="button"
            onClick={() => handleCategoryChange("all")}
            className="mt-6 btn btn-primary"
          >
            View All Menswear
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-6">
          {visibleProducts.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      )}

      <SizeGuideModal
        key={`${initialGuideTab}-${sizeGuideOpen}`}
        open={sizeGuideOpen}
        onClose={() => setSizeGuideOpen(false)}
        initialTab={initialGuideTab}
      />
    </div>
  );
}
