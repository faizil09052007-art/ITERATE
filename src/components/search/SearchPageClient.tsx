"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Search, X } from "lucide-react";
import { ProductCard } from "@/components/product/ProductCard";
import { getFeaturedProducts, searchProducts } from "@/lib/services/catalog";
import type { Product } from "@/types/product";

const SUGGESTED_TERMS = [
  "Linen",
  "Supima",
  "Pleated",
  "Burgundy",
  "Sage",
  "Shirts",
  "Pants",
  "T-Shirts",
];

function SearchInner({
  initialQuery,
  sourceProducts,
  catalogSource,
}: {
  initialQuery: string;
  sourceProducts: Product[];
  catalogSource: "database" | "unconfigured_preview";
}) {
  const router = useRouter();
  const [query, setQuery] = useState(initialQuery);

  const trimmed = query.trim();
  const results = useMemo(() => {
    if (!trimmed) return [];
    if (
      sourceProducts.length === 0 &&
      catalogSource === "unconfigured_preview"
    ) {
      return searchProducts(trimmed);
    }
    const q = trimmed.toLowerCase();
    return sourceProducts.filter((p) =>
      [p.name, p.subtitle, p.category, p.description, p.fabric, ...p.colors.map((c) => c.name)]
        .join(" ")
        .toLowerCase()
        .includes(q)
    );
  }, [catalogSource, sourceProducts, trimmed]);
  const curated = useMemo(
    () =>
    sourceProducts.length > 0
      ? sourceProducts.filter((p) => p.featured).slice(0, 4)
      : catalogSource === "unconfigured_preview"
      ? getFeaturedProducts(4)
      : [],
    [catalogSource, sourceProducts]
  );

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (trimmed) {
      router.replace(`/search?q=${encodeURIComponent(trimmed)}`, {
        scroll: false,
      });
    } else {
      router.replace("/search", { scroll: false });
    }
  };

  const applySuggestion = (term: string) => {
    setQuery(term);
    router.replace(`/search?q=${encodeURIComponent(term)}`, { scroll: false });
  };

  const clearSearch = () => {
    setQuery("");
    router.replace("/search", { scroll: false });
  };

  return (
    <div className="it-container pt-6 sm:pt-12 pb-14 sm:pb-24">
      <div className="max-w-2xl mx-auto text-center">
        <p className="it-eyebrow">Search Archive</p>
        <h1 className="it-heading text-3xl sm:text-5xl lg:text-6xl mt-1.5 sm:mt-2">
          Find Your Silhouette
        </h1>

        <form
          onSubmit={handleSearchSubmit}
          role="search"
          className="mt-8 flex flex-col sm:flex-row items-stretch sm:items-end gap-3"
        >
          <label htmlFor="catalog-search-input" className="visually-hidden">
            Search products by name, fabric, colour, or category
          </label>
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-[var(--iterate-ink-subtle)] absolute left-2 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              id="catalog-search-input"
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search by name, category, colour, or fabric..."
              className="w-full h-12 pl-9 pr-10 bg-transparent border-0 border-b border-[var(--iterate-border-strong)] focus:border-[var(--iterate-charcoal)] text-base sm:text-lg text-[var(--iterate-ink)] placeholder:text-[var(--iterate-ink-subtle)] rounded-none outline-none transition-colors"
            />
            {query && (
              <button
                type="button"
                onClick={clearSearch}
                aria-label="Clear search"
                className="absolute right-1 top-1/2 -translate-y-1/2 w-9 h-9 inline-flex items-center justify-center text-[var(--iterate-ink-subtle)] hover:text-[var(--iterate-ink)] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
          <button type="submit" className="btn btn-primary shrink-0">
            Search
          </button>
        </form>

        {/* Suggested Queries */}
        <div className="mt-5 flex flex-wrap items-center justify-center gap-2">
          <span className="it-eyebrow text-[10px] mr-1">Popular:</span>
          {SUGGESTED_TERMS.map((term) => (
            <button
              key={term}
              type="button"
              onClick={() => applySuggestion(term)}
              data-selected={
                trimmed.toLowerCase() === term.toLowerCase() ? "true" : undefined
              }
              className="it-chip min-h-9 px-3 text-[11px] font-medium tracking-[0.12em] uppercase"
            >
              {term}
            </button>
          ))}
        </div>
      </div>

      {/* Results / Empty / No Results */}
      <div className="mt-12 pt-10 border-t border-[var(--iterate-border)]">
        {!trimmed ? (
          <div>
            <div className="flex items-baseline justify-between gap-4 mb-6">
              <h2 className="it-heading text-2xl sm:text-3xl">
                Start with Signature Pieces
              </h2>
              <Link href="/shop" className="it-link shrink-0">
                Browse All
              </Link>
            </div>
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
              {curated.map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>
          </div>
        ) : results.length === 0 ? (
          <div className="max-w-lg mx-auto text-center py-14 px-6 sm:px-10 border border-[var(--iterate-border)] bg-[var(--iterate-surface)]">
            <h2 className="it-heading text-2xl sm:text-3xl">
              No pieces matched &ldquo;{trimmed}&rdquo;
            </h2>
            <p className="text-sm text-[var(--iterate-ink-muted)] mt-3 leading-relaxed">
              Try searching for broader terms like &ldquo;Linen&rdquo;,
              &ldquo;Trouser&rdquo;, &ldquo;Supima&rdquo;, or explore our full
              catalog.
            </p>
            <div className="mt-7 flex flex-col sm:flex-row justify-center gap-3">
              <button
                type="button"
                onClick={clearSearch}
                className="btn btn-outline"
              >
                Clear Search
              </button>
              <Link href="/shop" className="btn btn-primary">
                Explore All Menswear
              </Link>
            </div>
          </div>
        ) : (
          <div>
            <div className="flex items-baseline justify-between gap-4 mb-6">
              <p className="text-xs sm:text-sm text-[var(--iterate-ink-muted)]">
                Showing <strong className="text-[var(--iterate-ink)]">{results.length}</strong>{" "}
                {results.length === 1 ? "result" : "results"} for &ldquo;
                <strong className="text-[var(--iterate-ink)]">{trimmed}</strong>&rdquo;
              </p>
              <button
                type="button"
                onClick={clearSearch}
                className="it-link shrink-0 cursor-pointer"
              >
                Clear search
              </button>
            </div>
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
              {results.map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export function SearchPageClient({
  initialProducts = [],
  catalogSource = "unconfigured_preview",
}: {
  initialProducts?: Product[];
  catalogSource?: "database" | "unconfigured_preview";
}) {
  const searchParams = useSearchParams();
  const initialQuery = searchParams.get("q") ?? "";
  return (
    <SearchInner
      key={initialQuery}
      initialQuery={initialQuery}
      sourceProducts={initialProducts}
      catalogSource={catalogSource}
    />
  );
}
