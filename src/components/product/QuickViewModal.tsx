"use client";

import React, { useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { AlertCircle, Heart, ShoppingBag, X } from "lucide-react";
import {
  PincodeAvailabilityChecker,
  type PincodeCheckStatus,
} from "@/components/product/PincodeAvailabilityChecker";
import { useStore } from "@/context/StoreProvider";
import {
  formatINR,
  getCategoryLabel,
  getDisplayOriginalPrice,
  getVariantStock,
  isSizeAvailableForColor,
  PRODUCT_DISCOUNT_LABEL,
} from "@/lib/format";
import { PINCODE_MESSAGES } from "@/lib/pincode";
import type { Product, ProductSize } from "@/types/product";

function QuickViewContent({
  product,
  onClose,
}: {
  product: Product;
  onClose: () => void;
}) {
  const { addToCart, isInWishlist, toggleWishlist, verifiedPincode } = useStore();
  const [selectedColorId, setSelectedColorId] = useState<string>(
    product.colors[0]?.id ?? ""
  );
  const [selectedSize, setSelectedSize] = useState<ProductSize | null>(null);
  const [errorMsg, setErrorMsg] = useState<string>("");
  const [pinStatus, setPinStatus] = useState<PincodeCheckStatus>(
    verifiedPincode ? "available" : "idle"
  );
  const [pinPromptError, setPinPromptError] = useState("");

  const activeColor =
    product.colors.find((c) => c.id === selectedColorId) ?? product.colors[0];
  const displayImage =
    activeColor?.images[0] ?? product.images[0] ?? "/images/cat-shirts.jpg";

  const activeStock =
    activeColor && selectedSize
      ? getVariantStock(product, activeColor.id, selectedSize)
      : null;

  const isPinVerified = pinStatus === "available" && Boolean(verifiedPincode);
  const isPinHardBlocked =
    pinStatus === "unavailable" ||
    pinStatus === "invalid" ||
    pinStatus === "checking";

  const handleAddToCart = async () => {
    if (!isPinVerified) {
      setPinPromptError(PINCODE_MESSAGES.checkRequired);
      return;
    }
    if (!activeColor) return;
    if (!selectedSize) {
      setErrorMsg("Please select a size before adding to bag.");
      return;
    }
    const res = await addToCart({
      product,
      colorId: activeColor.id,
      size: selectedSize,
      quantity: 1,
      openDrawer: true,
    });
    if (res.ok) {
      onClose();
    } else if (res.reason) {
      setErrorMsg(res.reason);
    }
  };

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 md:items-stretch">
      <div className="relative aspect-[4/5] md:aspect-auto md:h-full md:min-h-[480px] bg-[var(--iterate-surface-alt)] overflow-hidden">
        <Image
          src={displayImage}
          alt={`${product.name} in ${activeColor?.name ?? ""}`}
          fill
          sizes="(max-width: 768px) 92vw, 420px"
          className="object-cover object-top"
        />
      </div>

      <div className="p-5 sm:p-7 flex flex-col justify-between gap-4">
        <div>
          <div className="flex items-start justify-between gap-4">
            <div className="min-w-0">
              <p className="text-[10px] font-semibold tracking-[0.2em] uppercase text-[var(--iterate-ink-subtle)]">
                {getCategoryLabel(product.category)} · {product.sku}
              </p>
              <h1
                id="quick-view-title"
                className="it-heading text-2xl sm:text-3xl mt-1.5 leading-tight"
              >
                {product.name}
              </h1>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close quick view"
              autoFocus
              className="shrink-0 p-2 rounded-full border border-[var(--iterate-border-strong)] bg-[rgb(251_247_241/0.75)] backdrop-blur-md hover:border-[var(--iterate-charcoal)] transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="flex flex-wrap items-baseline gap-2.5 mt-3 tabular-price">
            <span className="text-lg font-semibold text-[var(--iterate-ink)]">
              {formatINR(product.price)}
            </span>
            {getDisplayOriginalPrice(product.price) > product.price && (
              <span className="text-sm text-[var(--iterate-ink-subtle)] line-through">
                {formatINR(getDisplayOriginalPrice(product.price))}
              </span>
            )}
            <span className="bg-[var(--iterate-burgundy)] text-[var(--iterate-sand)] text-[10px] font-semibold tracking-[0.14em] uppercase px-2 py-0.5">
              {PRODUCT_DISCOUNT_LABEL}
            </span>
            <span className="text-[11px] text-[var(--iterate-ink-muted)]">
              Incl. of all taxes
            </span>
          </div>

          <p className="text-xs text-[var(--iterate-ink-muted)] leading-relaxed mt-2.5">
            {product.subtitle}
          </p>

          {/* Color Selection */}
          <div className="mt-4">
            <div className="flex items-center justify-between text-xs mb-2">
              <span className="uppercase tracking-[0.16em] text-[var(--iterate-ink-muted)]">
                Colour
              </span>
              <span className="font-medium text-[var(--iterate-ink)]">
                {activeColor?.name}
              </span>
            </div>
            <div className="flex items-center gap-2.5">
              {product.colors.map((color) => {
                const selected = color.id === activeColor?.id;
                return (
                  <button
                    key={color.id}
                    type="button"
                    onClick={() => {
                      setSelectedColorId(color.id);
                      setSelectedSize(null);
                      setErrorMsg("");
                    }}
                    aria-label={`Choose colour ${color.name}`}
                    aria-pressed={selected}
                    className={`w-7 h-7 rounded-full border transition-all cursor-pointer ${
                      selected
                        ? "ring-2 ring-offset-2 ring-[var(--iterate-charcoal)] border-[var(--iterate-charcoal)]"
                        : "border-[var(--iterate-border-strong)]"
                    }`}
                    style={{ backgroundColor: color.hex }}
                  />
                );
              })}
            </div>
          </div>

          {/* Size Selection */}
          <div className="mt-4">
            <div className="flex items-center justify-between text-xs mb-2">
              <span className="uppercase tracking-[0.16em] text-[var(--iterate-ink-muted)]">
                Select Size
              </span>
              {activeStock !== null && (
                <span className="text-[11px] text-[var(--iterate-ink)] font-medium">
                  {activeStock} in stock
                </span>
              )}
            </div>
            <div className="grid grid-cols-5 gap-2">
              {product.sizes.map((size) => {
                const available = activeColor
                  ? isSizeAvailableForColor(product, activeColor.id, size)
                  : false;
                const selected = selectedSize === size;
                return (
                  <button
                    key={size}
                    type="button"
                    disabled={!available}
                    aria-pressed={selected}
                    onClick={() => {
                      setSelectedSize(size);
                      setErrorMsg("");
                    }}
                    className="it-chip min-h-[2.5rem] min-w-0"
                  >
                    {size}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="mt-4">
            <PincodeAvailabilityChecker
              inputId="quick-view-pincode"
              compact
              promptError={pinPromptError}
              onClearPromptError={() => setPinPromptError("")}
              onStatusChange={(nextStatus) => {
                setPinStatus(nextStatus);
                if (nextStatus === "available") {
                  setPinPromptError("");
                }
              }}
            />
          </div>

          {errorMsg && (
            <p role="alert" className="mt-3 it-notice it-notice-error">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{errorMsg}</span>
            </p>
          )}
        </div>

        {/* Actions */}
        <div className="flex flex-col gap-2.5 pt-4 border-t border-[var(--iterate-border)]">
          <div className="flex gap-2.5">
            <button
              type="button"
              disabled={isPinHardBlocked}
              onClick={handleAddToCart}
              className="btn btn-primary flex-1"
            >
              <ShoppingBag />
              <span>Add to Bag</span>
            </button>
            <button
              type="button"
              onClick={() => toggleWishlist(product.id, product.name)}
              aria-label="Toggle wishlist"
              aria-pressed={isInWishlist(product.id)}
              className={`w-12 border flex items-center justify-center transition-colors cursor-pointer ${
                isInWishlist(product.id)
                  ? "border-[var(--iterate-burgundy)] bg-[var(--iterate-burgundy-soft)] text-[var(--iterate-burgundy)]"
                  : "border-[var(--iterate-border-strong)] bg-[var(--iterate-surface)] hover:border-[var(--iterate-charcoal)]"
              }`}
            >
              <Heart
                className="w-4 h-4"
                fill={isInWishlist(product.id) ? "currentColor" : "none"}
              />
            </button>
          </div>
          <Link
            href={`/product/${product.slug}`}
            onClick={onClose}
            className="btn btn-outline btn-sm w-full"
          >
            View Full Product Details
          </Link>
        </div>
      </div>
    </div>
  );
}

export function QuickViewModal() {
  const { quickViewProduct, closeQuickView } = useStore();
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (quickViewProduct) {
      if (!dialog.open) {
        dialog.showModal();
      }
    } else if (dialog.open) {
      dialog.close();
    }
  }, [quickViewProduct]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    const handleCancel = (e: Event) => {
      e.preventDefault();
      closeQuickView();
    };

    const outside = (e: PointerEvent) => {
      const r = dialog.getBoundingClientRect();
      return (
        e.clientX < r.left ||
        e.clientX > r.right ||
        e.clientY < r.top ||
        e.clientY > r.bottom
      );
    };

    let pressedOutside = false;
    const onPointerDown = (e: PointerEvent) => {
      pressedOutside = outside(e);
    };
    const onPointerUp = (e: PointerEvent) => {
      if (pressedOutside && outside(e)) {
        closeQuickView();
      }
    };

    dialog.addEventListener("cancel", handleCancel);
    dialog.addEventListener("pointerdown", onPointerDown);
    dialog.addEventListener("pointerup", onPointerUp);
    return () => {
      dialog.removeEventListener("cancel", handleCancel);
      dialog.removeEventListener("pointerdown", onPointerDown);
      dialog.removeEventListener("pointerup", onPointerUp);
    };
  }, [closeQuickView]);

  return (
    <dialog
      ref={dialogRef}
      closedby="any"
      aria-labelledby="quick-view-title"
      className="m-auto w-[min(92vw,860px)] max-h-[90dvh] bg-[var(--iterate-bg)] text-[var(--iterate-ink)] border border-[var(--iterate-border-strong)] p-0 shadow-2xl overflow-y-auto"
    >
      {quickViewProduct && (
        <QuickViewContent
          key={quickViewProduct.id}
          product={quickViewProduct}
          onClose={closeQuickView}
        />
      )}
    </dialog>
  );
}
