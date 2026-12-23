"use client";

import React, { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { Eye, Heart } from "lucide-react";
import { useStore } from "@/context/StoreProvider";
import {
  formatINR,
  getCategoryLabel,
  getDisplayOriginalPrice,
  getTotalProductStock,
  isSizeAvailableForColor,
  PRODUCT_DISCOUNT_LABEL,
} from "@/lib/format";
import type { Product } from "@/types/product";

interface ProductCardProps {
  product: Product;
  priority?: boolean;
}

export function ProductCard({ product, priority = false }: ProductCardProps) {
  const { isInWishlist, toggleWishlist, openQuickView } = useStore();
  const [selectedColorId, setSelectedColorId] = useState(
    product.colors[0]?.id ?? ""
  );
  const [isHovered, setIsHovered] = useState(false);

  const activeColor =
    product.colors.find((c) => c.id === selectedColorId) ?? product.colors[0];

  const primaryImage =
    activeColor?.images[0] ?? product.images[0] ?? "/images/cat-shirts.jpg";
  const secondaryImage =
    activeColor?.images[1] ?? product.images[1] ?? primaryImage;

  const wishlisted = isInWishlist(product.id);
  const totalStock = getTotalProductStock(product);
  const isSoldOut = product.status === "sold_out" || totalStock === 0;
  const displayOriginalPrice = getDisplayOriginalPrice(product.price);

  const badgeLabel = isSoldOut ? "Sold Out" : PRODUCT_DISCOUNT_LABEL;

  return (
    <article
      className="group flex flex-col bg-[var(--iterate-surface)] border border-[var(--iterate-border)] transition-colors duration-300 hover:border-[var(--iterate-charcoal)]"
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
    >
      {/* 3:4 Editorial Image Stage */}
      <div className="relative aspect-[3/4] w-full overflow-hidden bg-[var(--iterate-surface-alt)]">
        <Link
          href={`/product/${product.slug}`}
          className="block w-full h-full relative"
          aria-label={`View ${product.name}`}
        >
          <Image
            src={primaryImage}
            alt={`${product.name} in ${activeColor?.name ?? "default"}`}
            fill
            sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
            priority={priority}
            className={`object-cover object-top transition-all duration-500 ${
              isHovered && secondaryImage !== primaryImage
                ? "opacity-0 scale-[1.02]"
                : "opacity-100 group-hover:scale-[1.03]"
            }`}
          />
          {secondaryImage !== primaryImage && (
            <Image
              src={secondaryImage}
              alt={`${product.name} alternate view`}
              fill
              sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
              className={`object-cover object-top transition-all duration-500 ${
                isHovered ? "opacity-100 scale-[1.02]" : "opacity-0"
              }`}
            />
          )}
        </Link>

        {/* Minimal Corner Tag */}
        {badgeLabel && (
          <span
            className={`absolute top-2.5 left-2.5 pointer-events-none text-[11px] md:text-[10px] font-semibold tracking-[0.14em] uppercase px-2 py-0.5 ${
              isSoldOut
                ? "bg-[var(--iterate-charcoal)] text-[var(--iterate-sand)]"
                : "bg-[var(--iterate-burgundy)] text-[var(--iterate-sand)]"
            }`}
          >
            {badgeLabel}
          </span>
        )}

        {/* Wishlist Button */}
        <button
          type="button"
          onClick={() => toggleWishlist(product.id, product.name)}
          aria-label={
            wishlisted
              ? `Remove ${product.name} from wishlist`
              : `Save ${product.name} to wishlist`
          }
          aria-pressed={wishlisted}
          className={`absolute top-2.5 right-2.5 w-9 h-9 md:w-8 md:h-8 rounded-full flex items-center justify-center border backdrop-blur-md shadow-[inset_0_1px_1px_rgba(255,255,255,0.45),0_4px_10px_rgba(37,35,33,0.12)] transition-all cursor-pointer ${
            wishlisted
              ? "bg-[var(--iterate-burgundy)]/90 border-[rgb(232_210_181/0.35)] text-[var(--iterate-sand)]"
              : "bg-[rgb(251_247_241/0.78)] border-[var(--iterate-border-strong)] text-[var(--iterate-ink)] hover:border-[var(--iterate-burgundy)] hover:text-[var(--iterate-burgundy)]"
          }`}
        >
          <Heart
            className="w-3.5 h-3.5"
            fill={wishlisted ? "currentColor" : "none"}
          />
        </button>

        {/* Quick View Bar */}
        <div className="absolute inset-x-0 bottom-0 p-2.5 sm:opacity-0 sm:translate-y-1 sm:group-hover:opacity-100 sm:group-hover:translate-y-0 sm:group-focus-within:opacity-100 sm:group-focus-within:translate-y-0 transition-all duration-200">
          <button
            type="button"
            onClick={() => openQuickView(product)}
            className="w-full rounded-full flex items-center justify-center gap-2 bg-[rgb(251_247_241/0.82)] hover:bg-[var(--iterate-charcoal)]/90 text-[var(--iterate-ink)] hover:text-[var(--iterate-sand)] border border-[var(--iterate-border-strong)] hover:border-[var(--iterate-charcoal)] backdrop-blur-md shadow-[inset_0_1px_1px_rgba(255,255,255,0.6),0_4px_12px_rgba(37,35,33,0.12)] py-2.5 md:py-2 text-[11px] md:text-[10px] font-semibold tracking-[0.18em] uppercase transition-all cursor-pointer"
          >
            <Eye className="w-3.5 h-3.5" />
            <span>Quick View</span>
          </button>
        </div>
      </div>

      {/* Product Metadata */}
      <div className="flex flex-col flex-1 p-3.5 sm:p-4 gap-1.5">
        <span className="text-[11px] md:text-[10px] font-medium tracking-[0.18em] uppercase text-[var(--iterate-ink-subtle)]">
          {getCategoryLabel(product.category)}
        </span>

        <Link
          href={`/product/${product.slug}`}
          className="text-sm sm:text-[15px] font-semibold leading-snug text-[var(--iterate-ink)] hover:text-[var(--iterate-burgundy)] transition-colors line-clamp-1"
        >
          {product.name}
        </Link>

        <div className="flex flex-wrap items-baseline gap-2 tabular-price">
          <span className="text-sm font-semibold text-[var(--iterate-ink)]">
            {formatINR(product.price)}
          </span>
          {displayOriginalPrice > product.price && (
            <span className="text-xs text-[var(--iterate-ink-subtle)] line-through">
              {formatINR(displayOriginalPrice)}
            </span>
          )}
          <span className="text-[11px] md:text-[10px] font-semibold tracking-[0.1em] uppercase text-[var(--iterate-burgundy)]">
            {PRODUCT_DISCOUNT_LABEL}
          </span>
        </div>

        {/* Swatches & Sizes */}
        <div className="mt-auto pt-2.5 border-t border-[var(--iterate-border)] flex flex-wrap items-center justify-between gap-2">
          <div
            className="flex items-center gap-2 md:gap-1.5"
            role="group"
            aria-label={`Available colours for ${product.name}`}
          >
            {product.colors.map((color) => {
              const isSelected = color.id === activeColor?.id;
              return (
                <button
                  key={color.id}
                  type="button"
                  onClick={() => setSelectedColorId(color.id)}
                  aria-label={`Select colour ${color.name}`}
                  aria-pressed={isSelected}
                  className={`w-5 h-5 md:w-3.5 md:h-3.5 rounded-full border transition-transform cursor-pointer ${
                    isSelected
                      ? "ring-1 ring-offset-2 ring-[var(--iterate-charcoal)] border-[var(--iterate-charcoal)] scale-110"
                      : "border-[var(--iterate-border-strong)] hover:scale-105"
                  }`}
                  style={{ backgroundColor: color.hex }}
                />
              );
            })}
          </div>

          <div
            className="flex items-center gap-1 text-[11px] md:text-[10px] tracking-wider text-[var(--iterate-ink-muted)]"
            aria-label="Available sizes"
          >
            {product.sizes.map((size) => {
              const available = activeColor
                ? isSizeAvailableForColor(product, activeColor.id, size)
                : false;
              return (
                <span
                  key={size}
                  className={
                    available
                      ? "text-[var(--iterate-ink)] font-medium"
                      : "text-[var(--iterate-ink-subtle)]/40 line-through"
                  }
                >
                  {size}
                </span>
              );
            })}
          </div>
        </div>
      </div>
    </article>
  );
}
