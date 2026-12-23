"use client";

import React, { useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  ArrowRight,
  Check,
  Heart,
  Minus,
  Plus,
  Ruler,
  ShieldCheck,
  ShoppingBag,
  Truck,
} from "lucide-react";
import {
  PincodeAvailabilityChecker,
  type PincodeCheckStatus,
} from "@/components/product/PincodeAvailabilityChecker";
import {
  SizeGuideModal,
  type SizeGuideTab,
} from "@/components/product/SizeGuideModal";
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

interface ProductDetailClientProps {
  product: Product;
  relatedProducts?: Product[];
}

export function ProductDetailClient({
  product: initialProduct,
}: ProductDetailClientProps) {
  const router = useRouter();
  const {
    addToCart,
    isInWishlist,
    toggleWishlist,
    verifiedPincode,
    catalogProducts,
  } = useStore();

  const product = useMemo(
    () =>
      catalogProducts.find((p) => p.id === initialProduct.id) ?? initialProduct,
    [catalogProducts, initialProduct]
  );

  const [selectedColorId, setSelectedColorId] = useState(
    product.colors[0]?.id ?? ""
  );
  const [selectedSize, setSelectedSize] = useState<ProductSize | null>(null);
  const [activeImageIndex, setActiveImageIndex] = useState(0);
  const [quantity, setQuantity] = useState(1);
  const [selectionError, setSelectionError] = useState("");
  const [pinStatus, setPinStatus] = useState<PincodeCheckStatus>(
    verifiedPincode ? "available" : "idle"
  );
  const [pinPromptError, setPinPromptError] = useState("");

  const [sizeGuideOpen, setSizeGuideOpen] = useState(false);

  const initialSizeGuideTab: SizeGuideTab =
    product.category === "t-shirts"
      ? "tshirt"
      : product.category === "pants"
      ? "pant"
      : "shirt";

  const activeColor =
    product.colors.find((c) => c.id === selectedColorId) ?? product.colors[0];

  const galleryImages = useMemo(() => {
    const colorImgs = activeColor?.images ?? [];
    const combined = [...colorImgs, ...product.images];
    return Array.from(new Set(combined));
  }, [activeColor, product.images]);

  const activeImage = galleryImages[activeImageIndex] ?? galleryImages[0];
  const displayOriginalPrice = getDisplayOriginalPrice(product.price);

  const variantStock =
    activeColor && selectedSize
      ? getVariantStock(product, activeColor.id, selectedSize)
      : null;

  const wishlisted = isInWishlist(product.id);

  const handleColorSwitch = (colorId: string) => {
    setSelectedColorId(colorId);
    setActiveImageIndex(0);
    setQuantity(1);
    setSelectionError("");
    if (selectedSize && !isSizeAvailableForColor(product, colorId, selectedSize)) {
      setSelectedSize(null);
    }
  };

  const handleSizeSelect = (size: ProductSize) => {
    setSelectedSize(size);
    setQuantity(1);
    setSelectionError("");
  };

  const isPinVerified = pinStatus === "available" && Boolean(verifiedPincode);
  const isPinHardBlocked =
    pinStatus === "unavailable" ||
    pinStatus === "invalid" ||
    pinStatus === "checking";

  const handleAdd = async (goToBag: boolean) => {
    if (!isPinVerified) {
      setPinPromptError(PINCODE_MESSAGES.checkRequired);
      return;
    }
    if (product.colors.length > 1 && !activeColor) {
      setSelectionError("Please select a colour.");
      return;
    }
    if (!selectedSize) {
      setSelectionError("Please select a size (S–XXL) before continuing.");
      return;
    }
    const res = await addToCart({
      product,
      colorId: activeColor.id,
      size: selectedSize,
      quantity,
      openDrawer: !goToBag,
    });
    if (!res.ok) {
      setSelectionError(res.reason ?? "Unable to add this variant.");
      return;
    }
    if (goToBag) {
      router.push("/cart");
    }
  };

  return (
    <div className="it-container py-5 sm:py-6 lg:py-6">
      {/* Breadcrumb */}
      <nav
        aria-label="Breadcrumb"
        className="text-xs text-[var(--iterate-ink-subtle)] mb-4 lg:mb-4 flex items-center gap-2 flex-wrap"
      >
        <Link href="/" className="hover:text-[var(--iterate-ink)] transition-colors">
          Home
        </Link>
        <span>/</span>
        <Link href="/shop" className="hover:text-[var(--iterate-ink)] transition-colors">
          Shop
        </Link>
        <span>/</span>
        <Link
          href={`/shop?category=${product.category}`}
          className="hover:text-[var(--iterate-ink)] transition-colors"
        >
          {getCategoryLabel(product.category)}
        </Link>
        <span>/</span>
        <span className="text-[var(--iterate-ink)] font-medium">
          {product.name}
        </span>
      </nav>

      {/* Main Product Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-10 items-start">
        {/* LEFT: Image Gallery */}
        <div className="lg:col-span-6 flex flex-col-reverse sm:flex-row gap-3">
          {/* Thumbnails */}
          <div className="flex sm:flex-col gap-2 overflow-x-auto sm:w-16 shrink-0 no-scrollbar">
            {galleryImages.map((img, idx) => {
              const isSelected = idx === activeImageIndex;
              return (
                <button
                  key={`${img}-${idx}`}
                  type="button"
                  onClick={() => setActiveImageIndex(idx)}
                  aria-label={`View image ${idx + 1} of ${product.name}`}
                  aria-current={isSelected ? "true" : undefined}
                  className={`relative w-14 sm:w-16 aspect-[3/4] shrink-0 overflow-hidden border transition-all cursor-pointer ${
                    isSelected
                      ? "border-[var(--iterate-charcoal)] ring-1 ring-[var(--iterate-charcoal)]"
                      : "border-[var(--iterate-border)] opacity-70 hover:opacity-100"
                  }`}
                >
                  <Image
                    src={img}
                    alt={`${product.name} thumbnail ${idx + 1}`}
                    fill
                    sizes="64px"
                    className="object-cover object-top"
                  />
                </button>
              );
            })}
          </div>

          {/* Primary Image */}
          <div className="group relative flex-1 aspect-[3/4] lg:aspect-auto lg:h-[clamp(490px,calc(100dvh-160px),650px)] bg-[var(--iterate-surface-alt)] border border-[var(--iterate-border-strong)] overflow-hidden">
            <Image
              src={activeImage}
              alt={`${product.name} in ${activeColor?.name ?? "default"}`}
              fill
              priority
              sizes="(max-width: 1024px) 100vw, 50vw"
              className="object-cover object-top transition-transform duration-700 ease-out group-hover:scale-[1.02]"
            />
            {product.newArrival && (
              <span className="absolute top-3.5 left-3.5 bg-[rgb(246_237_225/0.92)] backdrop-blur-sm border border-[var(--iterate-border-strong)] border-l-2 border-l-[var(--iterate-burgundy)] px-3 py-1 text-[10px] font-semibold tracking-[0.18em] uppercase text-[var(--iterate-ink)]">
                New Arrival
              </span>
            )}
            {galleryImages.length > 1 && (
              <span className="absolute bottom-3.5 right-3.5 bg-[rgb(246_237_225/0.9)] backdrop-blur-sm border border-[var(--iterate-border)] px-2.5 py-1 font-mono text-[10px] tracking-[0.18em] text-[var(--iterate-ink-muted)] tabular-price">
                {String(activeImageIndex + 1).padStart(2, "0")} /{" "}
                {String(galleryImages.length).padStart(2, "0")}
              </span>
            )}
          </div>
        </div>

        {/* RIGHT: Product Controls & Specs */}
        <div className="lg:col-span-6 space-y-3.5 lg:space-y-4">
          <div className="border-b border-[var(--iterate-border)] pb-3.5 lg:pb-4">
            <div className="flex items-center justify-between text-[10px] font-semibold tracking-[0.22em] uppercase text-[var(--iterate-ink-subtle)]">
              <span className="inline-flex items-center gap-2">
                <span className="w-4 h-px bg-[var(--iterate-burgundy)]" />
                <span>{getCategoryLabel(product.category)}</span>
              </span>
              <span className="font-mono tracking-[0.16em]">{product.sku}</span>
            </div>
            <h1 className="it-heading text-2xl sm:text-3xl lg:text-[2.25rem] mt-1.5 leading-[1.08]">
              {product.name}
            </h1>
            <p className="text-xs sm:text-sm text-[var(--iterate-ink-muted)] mt-1.5 leading-snug">
              {product.subtitle}
            </p>

            <div className="mt-3 flex flex-wrap items-center gap-2.5 tabular-price">
              <span className="text-2xl font-semibold text-[var(--iterate-ink)]">
                {formatINR(product.price)}
              </span>
              {displayOriginalPrice > product.price && (
                <span className="text-sm sm:text-base text-[var(--iterate-ink-subtle)] line-through">
                  {formatINR(displayOriginalPrice)}
                </span>
              )}
              <span className="bg-[var(--iterate-burgundy)] text-[var(--iterate-sand)] text-[10px] font-semibold tracking-[0.16em] uppercase px-2.5 py-0.5">
                {PRODUCT_DISCOUNT_LABEL}
              </span>
            </div>
            <p className="text-[11px] text-[var(--iterate-ink-subtle)] mt-1">
              Inclusive of all taxes · Prices shown in INR
            </p>
          </div>

          {/* Colour Selector */}
          <div>
            <div className="flex items-center justify-between text-xs mb-1.5">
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
                    onClick={() => handleColorSwitch(color.id)}
                    aria-label={`Select colour ${color.name}`}
                    aria-pressed={selected}
                    className={`w-7 h-7 rounded-full border transition-transform cursor-pointer ${
                      selected
                        ? "ring-2 ring-offset-2 ring-[var(--iterate-charcoal)] border-[var(--iterate-charcoal)] scale-105"
                        : "border-[var(--iterate-border-strong)] hover:scale-105"
                    }`}
                    style={{ backgroundColor: color.hex }}
                  />
                );
              })}
            </div>
          </div>

          {/* Size Selector + Size Guide */}
          <div>
            <div className="flex items-center justify-between text-xs mb-1.5">
              <span className="uppercase tracking-[0.16em] text-[var(--iterate-ink-muted)]">
                Select Size
              </span>
              <button
                type="button"
                onClick={() => setSizeGuideOpen(true)}
                className="inline-flex items-center gap-1.5 text-[11px] font-semibold tracking-[0.12em] uppercase text-[var(--iterate-burgundy)] border-b border-[rgb(89_9_7/0.35)] hover:border-[var(--iterate-burgundy)] pb-0.5 transition-colors cursor-pointer"
              >
                <Ruler className="w-3.5 h-3.5" />
                <span>Size Guide</span>
              </button>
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
                    onClick={() => handleSizeSelect(size)}
                    className="it-chip min-w-0 min-h-[2.375rem]"
                  >
                    {size}
                  </button>
                );
              })}
            </div>

            {/* Live Stock Status */}
            <div className="mt-2 text-xs">
              {selectedSize ? (
                variantStock && variantStock > 0 ? (
                  <p className="text-[var(--iterate-ink)] font-medium flex items-center gap-1.5">
                    <Check className="w-3.5 h-3.5 shrink-0" />
                    <span>
                      In stock — {variantStock}{" "}
                      {variantStock === 1 ? "unit" : "units"} available in{" "}
                      {activeColor?.name} / {selectedSize}
                    </span>
                  </p>
                ) : (
                  <p className="text-[var(--iterate-burgundy)] font-medium flex items-center gap-1.5">
                    <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                    <span>Out of stock in this size.</span>
                  </p>
                )
              ) : (
                <p className="text-[var(--iterate-ink-subtle)]">
                  Select a size to view variant stock availability.
                </p>
              )}
            </div>
          </div>

          {/* Delivery PIN Code Verification */}
          <PincodeAvailabilityChecker
            inputId="pdp-pincode"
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

          {/* Quantity + CTA Row */}
          <div className="space-y-2.5 pt-0.5">
            <div className="flex items-center gap-2.5">
              <div className="inline-flex items-center rounded-full border border-[var(--iterate-border-strong)] bg-[rgb(251_247_241/0.72)] backdrop-blur-md shadow-[inset_0_1px_1px_rgba(255,255,255,0.55),0_2px_8px_rgba(37,35,33,0.08)] h-11 overflow-hidden">
                <button
                  type="button"
                  onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                  aria-label="Decrease quantity"
                  className="w-10 h-full flex items-center justify-center hover:bg-[var(--iterate-surface-alt)] transition-colors cursor-pointer"
                >
                  <Minus className="w-3.5 h-3.5" />
                </button>
                <span className="w-9 text-center text-xs font-semibold tabular-price">
                  {quantity}
                </span>
                <button
                  type="button"
                  disabled={
                    variantStock !== null ? quantity >= variantStock : false
                  }
                  onClick={() =>
                    setQuantity((q) =>
                      variantStock !== null ? Math.min(variantStock, q + 1) : q + 1
                    )
                  }
                  aria-label="Increase quantity"
                  className="w-10 h-full flex items-center justify-center hover:bg-[var(--iterate-surface-alt)] disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                </button>
              </div>

              <button
                type="button"
                disabled={isPinHardBlocked}
                onClick={() => void handleAdd(false)}
                className="btn btn-primary flex-1 min-h-[2.75rem]"
              >
                <ShoppingBag />
                <span>Add to Bag</span>
              </button>

              <button
                type="button"
                onClick={() => toggleWishlist(product.id, product.name)}
                aria-label={
                  wishlisted ? "Remove from wishlist" : "Add to wishlist"
                }
                aria-pressed={wishlisted}
                className={`w-11 h-11 rounded-full border backdrop-blur-md shadow-[inset_0_1px_1px_rgba(255,255,255,0.5),0_4px_10px_rgba(37,35,33,0.1)] flex items-center justify-center transition-all cursor-pointer ${
                  wishlisted
                    ? "border-[var(--iterate-burgundy)] bg-[var(--iterate-burgundy-soft)]/85 text-[var(--iterate-burgundy)]"
                    : "border-[var(--iterate-border-strong)] bg-[rgb(251_247_241/0.72)] hover:border-[var(--iterate-charcoal)]"
                }`}
              >
                <Heart
                  className="w-4 h-4"
                  fill={wishlisted ? "currentColor" : "none"}
                />
              </button>
            </div>

            <button
              type="button"
              disabled={isPinHardBlocked}
              onClick={() => void handleAdd(true)}
              className="btn btn-dark w-full min-h-[2.625rem]"
            >
              <span>Buy Now — Review in Bag</span>
              <ArrowRight />
            </button>

            {selectionError && (
              <p role="alert" className="it-notice it-notice-error">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{selectionError}</span>
              </p>
            )}
          </div>

          {/* Product Details */}
          <div className="bg-[var(--iterate-surface)] border border-[var(--iterate-border)] p-3.5 sm:p-4 space-y-2.5 text-xs">
            <div>
              <h2 className="it-eyebrow text-[var(--iterate-ink)] mb-1.5 inline-flex items-center gap-2">
                <span>Product Details</span>
              </h2>
              <p className="text-[var(--iterate-ink-muted)] leading-relaxed">
                Thoughtfully designed for everyday wear, combining effortless
                comfort with a clean and versatile style. An essential addition
                to a modern wardrobe.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-2 border-t border-[var(--iterate-border)] text-[10.5px] tracking-[0.06em] text-[var(--iterate-ink-muted)]">
              <div className="flex items-center gap-2">
                <Truck className="w-4 h-4 text-[var(--iterate-burgundy)] shrink-0" />
                <span>FREE SHIPPING ON ORDERS ABOVE ₹1,999</span>
              </div>
              <div className="flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-[var(--iterate-burgundy)] shrink-0" />
                <span>GET EXTRA 5% OFF ON ORDERS ABOVE ₹2,499</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Mobile-only Sticky Bottom Purchase Bar */}
      <div
        className="md:hidden fixed inset-x-0 bottom-0 z-30 bg-[var(--iterate-surface)]/95 backdrop-blur-sm border-t border-[var(--iterate-border-strong)] px-3.5 py-2.5 flex items-center gap-2.5 shadow-[0_-4px_16px_rgb(37_35_33/0.08)]"
        style={{ paddingBottom: "max(0.625rem, env(safe-area-inset-bottom, 0px))" }}
      >
        <div className="inline-flex items-center rounded-full border border-[var(--iterate-border-strong)] bg-[rgb(246_237_225/0.8)] backdrop-blur-md shadow-[inset_0_1px_1px_rgba(255,255,255,0.5)] h-11 shrink-0 overflow-hidden">
          <button
            type="button"
            onClick={() => setQuantity((q) => Math.max(1, q - 1))}
            aria-label="Decrease quantity"
            className="w-9 h-full flex items-center justify-center cursor-pointer"
          >
            <Minus className="w-3.5 h-3.5" />
          </button>
          <span className="w-7 text-center text-xs font-semibold tabular-price">
            {quantity}
          </span>
          <button
            type="button"
            disabled={variantStock !== null ? quantity >= variantStock : false}
            onClick={() =>
              setQuantity((q) =>
                variantStock !== null ? Math.min(variantStock, q + 1) : q + 1
              )
            }
            aria-label="Increase quantity"
            className="w-9 h-full flex items-center justify-center disabled:opacity-40 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
          </button>
        </div>

        <button
          type="button"
          disabled={isPinHardBlocked}
          onClick={() => void handleAdd(false)}
          className="btn btn-primary flex-1 min-h-11"
        >
          <ShoppingBag />
          <span>Add to Bag · {formatINR(product.price * quantity)}</span>
        </button>
      </div>

      {/* Size Guide Modal */}
      <SizeGuideModal
        open={sizeGuideOpen}
        onClose={() => setSizeGuideOpen(false)}
        initialTab={initialSizeGuideTab}
        selectedSize={selectedSize}
      />
    </div>
  );
}
