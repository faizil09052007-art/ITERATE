"use client";

import React, { useSyncExternalStore } from "react";
import Image from "next/image";
import Link from "next/link";
import { Check, Minus, Plus, ShoppingBag, Trash2 } from "lucide-react";
import { useStore } from "@/context/StoreProvider";
import {
  formatINR,
  getDisplayOriginalPrice,
  getVariantStock,
  PRODUCT_DISCOUNT_LABEL,
} from "@/lib/format";
import { calculateGuestOrderPricing } from "@/lib/pricing";
import { getProductById } from "@/lib/services/catalog";

export default function CartPage() {
  const pageIsHydrated = useSyncExternalStore(
    () => () => {},
    () => true,
    () => false
  );
  const {
    cart,
    cartCount,
    removeFromCart,
    updateCartQuantity,
    clearCart,
    isHydrated,
    catalogProducts,
    verifiedPincode,
    storeSettings,
  } = useStore();

  const cartIsHydrated = pageIsHydrated && isHydrated;
  const pricing = calculateGuestOrderPricing(cart, {
    ...verifiedPincode,
    freeShippingThresholdINR: storeSettings.freeShippingThresholdINR,
    standardShippingINR: storeSettings.standardShippingINR,
    districtShippingRates: storeSettings.districtShippingRates,
    orderDiscountThresholdINR: storeSettings.orderDiscountThresholdINR,
    orderDiscountPercent: storeSettings.orderDiscountPercent,
    discountActive: storeSettings.discountActive,
  });

  return (
    <div className="it-container pt-6 sm:pt-12 pb-14 sm:pb-24">
      <div className="border-b border-[var(--iterate-border)] pb-5 sm:pb-6 mb-6 sm:mb-10 flex flex-col sm:flex-row sm:items-end justify-between gap-3 sm:gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <p className="it-eyebrow">Order Review</p>
            <span className="text-[var(--iterate-border-strong)]" aria-hidden="true">
              /
            </span>
            <p
              aria-hidden="true"
              className="text-[11px] font-medium tracking-[0.14em] uppercase text-[var(--iterate-ink-subtle)]"
            >
              <span className="text-[var(--iterate-ink)] font-semibold">Bag</span>{" "}
              → Delivery → Confirm on WhatsApp
            </p>
          </div>
          <h1 className="it-heading text-4xl sm:text-5xl lg:text-6xl mt-2">
            Shopping Bag ({cartIsHydrated ? cartCount : 0})
          </h1>
        </div>
        {cartIsHydrated && cart.length > 0 && (
          <button
            type="button"
            onClick={() => clearCart()}
            className="text-[11px] font-semibold tracking-[0.16em] uppercase text-[var(--iterate-ink-muted)] hover:text-[var(--iterate-burgundy)] transition-colors self-start sm:self-auto cursor-pointer py-1"
          >
            Clear Entire Bag
          </button>
        )}
      </div>

      {!cartIsHydrated ? (
        <div className="h-64 it-skeleton" />
      ) : cart.length === 0 ? (
        <div className="max-w-lg mx-auto text-center py-16 px-6 sm:px-10 border border-[var(--iterate-border)] bg-[var(--iterate-surface)]">
          <div className="w-12 h-12 mx-auto border border-[var(--iterate-border-strong)] bg-[var(--iterate-bg)] flex items-center justify-center mb-5 text-[var(--iterate-ink-muted)]">
            <ShoppingBag className="w-5 h-5" />
          </div>
          <h2 className="it-heading text-3xl sm:text-4xl">
            Your shopping bag is empty
          </h2>
          <p className="text-sm text-[var(--iterate-ink-muted)] mt-3 leading-relaxed">
            Discover our collection of tailored shirts, pleated trousers, and
            refined everyday tees.
          </p>
          <Link href="/shop" className="btn btn-primary mt-7">
            Continue Shopping
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
          {/* Bag Items */}
          <div className="lg:col-span-8">
            <ul className="divide-y divide-[var(--iterate-border)] border border-[var(--iterate-border)] bg-[var(--iterate-surface)]">
              {cart.map((item) => {
                const catalogProduct =
                  catalogProducts.find((p) => p.id === item.productId) ??
                  getProductById(item.productId);
                const maxStock = catalogProduct
                  ? getVariantStock(catalogProduct, item.colorId, item.size)
                  : item.maxStock ?? 10;
                return (
                  <li
                    key={item.key}
                    className="p-4 sm:p-6 flex gap-4 sm:gap-6 items-start"
                  >
                    <Link
                      href={`/product/${item.slug}`}
                      className="relative w-24 sm:w-28 aspect-[3/4] shrink-0 bg-[var(--iterate-surface-alt)] border border-[var(--iterate-border)] overflow-hidden"
                    >
                      <Image
                        src={item.image}
                        alt={item.name}
                        fill
                        sizes="112px"
                        className="object-cover object-top"
                      />
                    </Link>

                    <div className="flex-1 min-w-0">
                      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-2">
                        <div>
                          <Link
                            href={`/product/${item.slug}`}
                            className="font-display text-xl sm:text-2xl text-[var(--iterate-ink)] hover:text-[var(--iterate-burgundy)] transition-colors"
                          >
                            {item.name}
                          </Link>
                          <div className="mt-1.5 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-[var(--iterate-ink-muted)]">
                            <span className="inline-flex items-center gap-1.5">
                              <span
                                className="w-3 h-3 rounded-full border border-[var(--iterate-border-strong)]"
                                style={{ backgroundColor: item.colorHex }}
                              />
                              {item.colorName}
                            </span>
                            <span aria-hidden="true">·</span>
                            <span>Size {item.size}</span>
                            <span aria-hidden="true">·</span>
                            <span className="tabular-price inline-flex items-baseline gap-1.5">
                              <span>{formatINR(item.price)} each</span>
                              <span className="text-[11px] text-[var(--iterate-ink-subtle)] line-through">
                                {formatINR(getDisplayOriginalPrice(item.price))}
                              </span>
                              <span className="text-[10px] font-semibold uppercase tracking-[0.08em] text-[var(--iterate-burgundy)]">
                                {PRODUCT_DISCOUNT_LABEL}
                              </span>
                            </span>
                          </div>
                        </div>

                        <div className="text-left sm:text-right tabular-price shrink-0">
                          <p className="text-base font-semibold text-[var(--iterate-ink)]">
                            {formatINR(item.price * item.quantity)}
                          </p>
                          <p className="text-xs text-[var(--iterate-ink-subtle)] line-through">
                            {formatINR(
                              getDisplayOriginalPrice(item.price) * item.quantity
                            )}
                          </p>
                        </div>
                      </div>

                      <div className="mt-5 flex flex-wrap items-center justify-between gap-2.5">
                        <div className="inline-flex items-center border border-[var(--iterate-border-strong)] bg-[var(--iterate-bg)]">
                          <button
                            type="button"
                            onClick={() =>
                              updateCartQuantity(item.key, item.quantity - 1)
                            }
                            aria-label="Decrease quantity"
                            className="w-9 h-9 flex items-center justify-center text-[var(--iterate-ink)] hover:bg-[var(--iterate-surface-alt)] transition-colors cursor-pointer"
                          >
                            <Minus className="w-3.5 h-3.5" />
                          </button>
                          <span className="w-8 text-center text-xs font-semibold tabular-price text-[var(--iterate-ink)]">
                            {item.quantity}
                          </span>
                          <button
                            type="button"
                            disabled={item.quantity >= maxStock}
                            onClick={() =>
                              updateCartQuantity(item.key, item.quantity + 1)
                            }
                            aria-label="Increase quantity"
                            className="w-9 h-9 flex items-center justify-center text-[var(--iterate-ink)] hover:bg-[var(--iterate-surface-alt)] transition-colors disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
                          >
                            <Plus className="w-3.5 h-3.5" />
                          </button>
                        </div>

                        <button
                          type="button"
                          onClick={() => removeFromCart(item.key)}
                          className="inline-flex items-center gap-1.5 min-h-[36px] px-1.5 text-xs text-[var(--iterate-ink-subtle)] hover:text-[var(--iterate-burgundy)] transition-colors cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          <span>Remove</span>
                        </button>
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>

            <div className="mt-6">
              <Link href="/shop" className="it-link">
                ← Continue Shopping
              </Link>
            </div>
          </div>

          {/* Summary Sidebar */}
          <aside className="lg:col-span-4">
            <div className="bg-[var(--iterate-surface)] border border-[var(--iterate-border)] p-6 sm:p-8 space-y-5 lg:sticky lg:top-28">
              <h2 className="it-eyebrow text-[var(--iterate-ink)] border-b border-[var(--iterate-border)] pb-3.5">
                Bag Summary
              </h2>

              <dl className="space-y-3 text-xs sm:text-sm tabular-price">
                <div className="flex justify-between items-baseline gap-3">
                  <dt className="text-[var(--iterate-ink-muted)]">
                    Original Value
                  </dt>
                  <dd className="shrink-0 text-right text-[var(--iterate-ink-subtle)] line-through">
                    {formatINR(pricing.originalSubtotal)}
                  </dd>
                </div>
                <div className="flex justify-between items-baseline gap-3">
                  <dt className="text-[var(--iterate-ink-muted)]">
                    Product Subtotal
                  </dt>
                  <dd className="shrink-0 text-right font-medium text-[var(--iterate-ink)]">
                    {formatINR(pricing.subtotal)}
                  </dd>
                </div>
                <div className="flex justify-between items-baseline gap-3">
                  <dt
                    className={
                      pricing.discount > 0
                        ? "text-[var(--iterate-burgundy)] font-medium"
                        : "text-[var(--iterate-ink-muted)]"
                    }
                  >
                    Automatic Discount (5% OFF)
                  </dt>
                  <dd
                    className={`shrink-0 text-right ${
                      pricing.discount > 0
                        ? "font-semibold text-[var(--iterate-burgundy)]"
                        : "text-[var(--iterate-ink-muted)]"
                    }`}
                  >
                    {pricing.discount > 0
                      ? `-${formatINR(pricing.discount)}`
                      : formatINR(0)}
                  </dd>
                </div>
                <div className="flex justify-between items-baseline gap-3">
                  <dt className="text-[var(--iterate-ink-muted)]">
                    Shipping Charge
                  </dt>
                  <dd className="shrink-0 text-right font-medium">
                    {pricing.isFreeShipping ? (
                      <span className="inline-flex items-center gap-1 text-[var(--iterate-ink)] font-semibold">
                        <Check className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>FREE</span>
                      </span>
                    ) : (
                      formatINR(pricing.shippingCharge)
                    )}
                  </dd>
                </div>
                <div className="flex justify-between items-baseline gap-3 pt-3.5 border-t border-[var(--iterate-border-strong)] text-base font-semibold text-[var(--iterate-ink)]">
                  <dt>Final Payable Amount</dt>
                  <dd className="shrink-0 text-right">
                    {formatINR(pricing.finalTotal)}
                  </dd>
                </div>
              </dl>

              <Link href="/checkout" className="btn btn-primary btn-lg w-full">
                Proceed to Buy
              </Link>
            </div>
          </aside>
        </div>
      )}
    </div>
  );
}
