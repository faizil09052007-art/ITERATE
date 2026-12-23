"use client";

import React from "react";
import Image from "next/image";
import Link from "next/link";
import { Heart, ShoppingBag, Trash2 } from "lucide-react";
import { useStore } from "@/context/StoreProvider";
import {
  formatINR,
  getCategoryLabel,
  getDisplayOriginalPrice,
  PRODUCT_DISCOUNT_LABEL,
} from "@/lib/format";
import { getAllProducts } from "@/lib/services/catalog";

export default function WishlistPage() {
  const {
    wishlistIds,
    removeFromWishlist,
    openQuickView,
    isHydrated,
    catalogProducts,
  } = useStore();

  const allProducts =
    catalogProducts.length > 0 ? catalogProducts : getAllProducts();
  const savedProducts = allProducts.filter((p) => wishlistIds.includes(p.id));

  return (
    <div className="it-container pt-6 sm:pt-12 pb-14 sm:pb-24">
      <div className="border-b border-[var(--iterate-border)] pb-5 sm:pb-6 mb-7 sm:mb-10 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="it-eyebrow">Saved Rotation</p>
          <h1 className="it-heading text-3xl sm:text-5xl lg:text-6xl mt-1.5 sm:mt-2">
            Wishlist ({isHydrated ? savedProducts.length : 0})
          </h1>
        </div>
      </div>

      {!isHydrated ? (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-6">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="aspect-[3/4] it-skeleton" />
          ))}
        </div>
      ) : savedProducts.length === 0 ? (
        <div className="max-w-lg mx-auto text-center py-16 px-6 sm:px-10 border border-[var(--iterate-border)] bg-[var(--iterate-surface)]">
          <div className="w-12 h-12 mx-auto border border-[var(--iterate-border-strong)] bg-[var(--iterate-bg)] flex items-center justify-center mb-5 text-[var(--iterate-ink-muted)]">
            <Heart className="w-5 h-5" />
          </div>
          <h2 className="it-heading text-2xl sm:text-3xl">
            Your wishlist is currently empty
          </h2>
          <p className="text-sm text-[var(--iterate-ink-muted)] mt-3 leading-relaxed">
            Tap the heart icon on any garment while browsing to curate your
            personal edit here.
          </p>
          <Link href="/shop" className="btn btn-primary mt-7">
            Explore Collection
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5 sm:gap-6">
          {savedProducts.map((product) => (
            <article
              key={product.id}
              className="border border-[var(--iterate-border)] bg-[var(--iterate-surface)] flex flex-col group"
            >
              <Link
                href={`/product/${product.slug}`}
                className="relative aspect-[3/4] bg-[var(--iterate-surface-alt)] overflow-hidden"
              >
                <Image
                  src={product.images[0]}
                  alt={product.name}
                  fill
                  sizes="(max-width: 640px) 100vw, 25vw"
                  className="object-cover object-top transition-transform duration-500 ease-[var(--ease-iterate)] group-hover:scale-[1.03]"
                />
              </Link>
              <div className="p-3 sm:p-5 flex-1 flex flex-col gap-1.5 sm:gap-2">
                <span className="it-eyebrow text-[10px] text-[var(--iterate-ink-subtle)]">
                  {getCategoryLabel(product.category)}
                </span>
                <Link
                  href={`/product/${product.slug}`}
                  className="text-sm font-medium text-[var(--iterate-ink)] hover:text-[var(--iterate-burgundy)] transition-colors line-clamp-1"
                >
                  {product.name}
                </Link>
                <div className="flex flex-wrap items-baseline gap-2 tabular-price">
                  <span className="text-sm font-semibold text-[var(--iterate-ink)]">
                    {formatINR(product.price)}
                  </span>
                  {getDisplayOriginalPrice(product.price) > product.price && (
                    <span className="text-xs text-[var(--iterate-ink-subtle)] line-through">
                      {formatINR(getDisplayOriginalPrice(product.price))}
                    </span>
                  )}
                  <span className="text-[10px] font-semibold tracking-[0.12em] uppercase text-[var(--iterate-burgundy)]">
                    {PRODUCT_DISCOUNT_LABEL}
                  </span>
                </div>

                <div className="mt-auto pt-3 sm:pt-4 flex gap-1.5 sm:gap-2">
                  <button
                    type="button"
                    onClick={() => openQuickView(product)}
                    className="btn btn-primary btn-sm flex-1 px-2 sm:px-3"
                  >
                    <ShoppingBag className="w-3.5 h-3.5 shrink-0" />
                    <span className="truncate">Select Size</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => removeFromWishlist(product.id)}
                    aria-label={`Remove ${product.name} from wishlist`}
                    className="w-10 h-10 inline-flex items-center justify-center border border-[var(--iterate-border-strong)] text-[var(--iterate-ink-muted)] hover:border-[var(--iterate-burgundy)] hover:text-[var(--iterate-burgundy)] transition-colors cursor-pointer shrink-0"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
