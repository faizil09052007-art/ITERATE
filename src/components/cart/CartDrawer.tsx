"use client";

import React, { useEffect } from "react";
import Image from "next/image";
import Link from "next/link";
import { AnimatePresence, motion } from "motion/react";
import { AlertCircle, Check, Minus, Plus, ShoppingBag, Trash2, X } from "lucide-react";
import { useStore } from "@/context/StoreProvider";
import {
  formatINR,
  getDisplayOriginalPrice,
  getVariantStock,
  PRODUCT_DISCOUNT_LABEL,
} from "@/lib/format";
import { calculateGuestOrderPricing } from "@/lib/pricing";
import { getProductById } from "@/lib/services/catalog";

export function CartDrawer() {
  const {
    cart,
    cartCount,
    isCartOpen,
    closeCart,
    removeFromCart,
    updateCartQuantity,
    catalogProducts,
    verifiedPincode,
  } = useStore();

  useEffect(() => {
    if (!isCartOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") closeCart();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isCartOpen, closeCart]);

  const pricing = calculateGuestOrderPricing(cart, verifiedPincode);

  return (
    <AnimatePresence>
      {isCartOpen && (
        <div
          className="fixed inset-0 z-50 flex justify-end"
          role="dialog"
          aria-modal="true"
          aria-labelledby="cart-drawer-title"
        >
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={closeCart}
            className="fixed inset-0 bg-[rgb(37_35_33/0.6)] backdrop-blur-[2px]"
          />

          {/* Drawer Panel */}
          <motion.aside
            initial={{ x: "100%" }}
            animate={{ x: 0 }}
            exit={{ x: "100%" }}
            transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
            className="relative z-10 w-full max-w-md bg-[var(--iterate-bg)] text-[var(--iterate-ink)] border-l border-[var(--iterate-border-strong)] h-full max-h-full overflow-y-auto sm:overflow-hidden sm:h-dvh flex flex-col shadow-2xl"
          >
            {/* Header */}
            <div className="shrink-0 px-4 py-3 sm:px-5 sm:py-4 border-b border-[var(--iterate-border)] flex items-center justify-between bg-[var(--iterate-surface)]">
              <div className="flex items-center gap-2.5">
                <ShoppingBag className="w-4 h-4 text-[var(--iterate-burgundy)]" />
                <h2
                  id="cart-drawer-title"
                  className="text-xs font-semibold tracking-[0.18em] uppercase"
                >
                  Shopping Bag ({cartCount})
                </h2>
              </div>
              <button
                type="button"
                onClick={closeCart}
                aria-label="Close shopping bag"
                className="p-2 text-[var(--iterate-ink-muted)] hover:text-[var(--iterate-ink)] transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Shipping & Discount Notice */}
            <div className="shrink-0 px-4 py-2 sm:px-5 sm:py-2.5 bg-[var(--iterate-beige-soft)] border-b border-[var(--iterate-border)] flex items-center justify-between gap-2 text-[11px] text-[var(--iterate-ink)] font-medium">
              <span>
                {pricing.qualifiesForOrderDiscount
                  ? "Extra 5% OFF + FREE Shipping applied"
                  : pricing.isFreeShipping
                  ? "FREE Shipping applied · 5% OFF ≥ ₹2,499"
                  : "FREE shipping ≥ ₹1,999 · 5% OFF ≥ ₹2,499"}
              </span>
              <span className="tabular-price">
                {pricing.isFreeShipping
                  ? "Shipping: FREE"
                  : `Shipping: ${formatINR(pricing.shippingCharge)}`}
              </span>
            </div>

            {/* Body */}
            <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain px-4 py-3 sm:px-5 sm:py-4">
              {cart.length === 0 ? (
                <div className="h-full flex flex-col items-center justify-center text-center py-12 px-4">
                  <div className="w-12 h-12 border border-[var(--iterate-border-strong)] flex items-center justify-center mb-4 text-[var(--iterate-ink-muted)]">
                    <ShoppingBag className="w-5 h-5" />
                  </div>
                  <p className="it-heading text-3xl">Your bag is empty</p>
                  <p className="text-xs text-[var(--iterate-ink-muted)] mt-2.5 max-w-xs leading-relaxed">
                    Explore our collection of tailored shirts, relaxed trousers,
                    and everyday tees.
                  </p>
                  <Link
                    href="/shop"
                    onClick={closeCart}
                    className="mt-6 btn btn-primary"
                  >
                    Continue Shopping
                  </Link>
                </div>
              ) : (
                <ul className="divide-y divide-[var(--iterate-border)]">
                  {cart.map((item) => {
                    const catalogProduct =
                      catalogProducts.find((p) => p.id === item.productId) ??
                      getProductById(item.productId);
                    const maxStock = catalogProduct
                      ? getVariantStock(catalogProduct, item.colorId, item.size)
                      : item.maxStock ?? 10;
                    return (
                      <li key={item.key} className="py-3 sm:py-4 flex gap-3 sm:gap-3.5">
                        <Link
                          href={`/product/${item.slug}`}
                          onClick={closeCart}
                          className="relative w-20 aspect-[3/4] shrink-0 bg-[var(--iterate-surface-alt)] border border-[var(--iterate-border)] overflow-hidden"
                        >
                          <Image
                            src={item.image}
                            alt={item.name}
                            fill
                            sizes="80px"
                            className="object-cover object-top"
                          />
                        </Link>
                        <div className="flex-1 min-w-0 flex flex-col justify-between">
                          <div>
                            <div className="flex items-start justify-between gap-2">
                              <Link
                                href={`/product/${item.slug}`}
                                onClick={closeCart}
                                className="text-sm font-semibold leading-snug hover:text-[var(--iterate-burgundy)] transition-colors line-clamp-1"
                              >
                                {item.name}
                              </Link>
                              <button
                                type="button"
                                onClick={() => removeFromCart(item.key)}
                                aria-label={`Remove ${item.name}`}
                                className="p-1 text-[var(--iterate-ink-subtle)] hover:text-[var(--iterate-burgundy)] transition-colors cursor-pointer"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                            <div className="mt-1 flex items-center gap-2 text-xs text-[var(--iterate-ink-muted)]">
                              <span
                                className="w-2.5 h-2.5 rounded-full border border-[var(--iterate-border-strong)]"
                                style={{ backgroundColor: item.colorHex }}
                              />
                              <span>{item.colorName}</span>
                              <span>·</span>
                              <span>Size {item.size}</span>
                            </div>
                          </div>

                          <div className="mt-3 flex items-center justify-between gap-2">
                            <div className="inline-flex items-center border border-[var(--iterate-border-strong)] bg-[var(--iterate-surface)]">
                              <button
                                type="button"
                                onClick={() =>
                                  updateCartQuantity(item.key, item.quantity - 1)
                                }
                                aria-label="Decrease quantity"
                                className="w-8 h-8 flex items-center justify-center hover:bg-[var(--iterate-surface-alt)] transition-colors cursor-pointer"
                              >
                                <Minus className="w-3 h-3" />
                              </button>
                              <span className="w-8 text-center text-xs font-semibold tabular-price">
                                {item.quantity}
                              </span>
                              <button
                                type="button"
                                disabled={item.quantity >= maxStock}
                                onClick={() =>
                                  updateCartQuantity(item.key, item.quantity + 1)
                                }
                                aria-label="Increase quantity"
                                className="w-8 h-8 flex items-center justify-center hover:bg-[var(--iterate-surface-alt)] disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
                              >
                                <Plus className="w-3 h-3" />
                              </button>
                            </div>
                            <div className="text-right tabular-price">
                              <span className="text-sm font-semibold">
                                {formatINR(item.price * item.quantity)}
                              </span>
                              <div className="flex items-center justify-end gap-1.5 text-[10px]">
                                <span className="text-[var(--iterate-ink-subtle)] line-through">
                                  {formatINR(
                                    getDisplayOriginalPrice(item.price) *
                                      item.quantity
                                  )}
                                </span>
                                <span className="font-semibold text-[var(--iterate-burgundy)]">
                                  {PRODUCT_DISCOUNT_LABEL}
                                </span>
                              </div>
                            </div>
                          </div>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>

            {/* Footer */}
            {cart.length > 0 && (
              <div
                className="shrink-0 max-h-[48dvh] sm:max-h-none overflow-y-auto border-t border-[var(--iterate-border-strong)] bg-[var(--iterate-surface)] px-4 py-3 sm:px-5 sm:py-4 space-y-1.5 sm:space-y-2.5"
                style={{ paddingBottom: "max(0.75rem, env(safe-area-inset-bottom, 0px))" }}
              >
                <div className="flex items-center justify-between text-xs text-[var(--iterate-ink-muted)] tabular-price">
                  <span>Product Subtotal</span>
                  <span className="font-medium text-[var(--iterate-ink)]">
                    {formatINR(pricing.subtotal)}
                  </span>
                </div>
                {pricing.discount > 0 && (
                  <div className="flex items-center justify-between text-xs tabular-price">
                    <span className="text-[var(--iterate-burgundy)] font-medium">
                      Automatic Discount (5% OFF)
                    </span>
                    <span className="font-semibold text-[var(--iterate-burgundy)]">
                      -{formatINR(pricing.discount)}
                    </span>
                  </div>
                )}
                <div className="flex items-center justify-between text-xs text-[var(--iterate-ink-muted)] tabular-price">
                  <span>Shipping Charge</span>
                  <span
                    className={
                      pricing.isFreeShipping
                        ? "font-semibold text-[var(--iterate-ink)]"
                        : ""
                    }
                  >
                    {pricing.isFreeShipping
                      ? "FREE"
                      : formatINR(pricing.shippingCharge)}
                  </span>
                </div>
                <div className="flex items-center justify-between pt-2 sm:pt-2.5 border-t border-[var(--iterate-border)]">
                  <span className="text-xs font-semibold uppercase tracking-[0.16em]">
                    Final Payable
                  </span>
                  <span className="text-base font-semibold tabular-price">
                    {formatINR(pricing.finalTotal)}
                  </span>
                </div>
                {verifiedPincode ? (
                  <p className="text-[11px] text-[var(--iterate-ink)] font-medium flex items-center gap-1.5">
                    <Check className="w-3.5 h-3.5 shrink-0" />
                    <span>
                      {verifiedPincode.locality}, Tamil Nadu (
                      {verifiedPincode.pincode})
                    </span>
                  </p>
                ) : (
                  <p className="text-[11px] text-[var(--iterate-burgundy)] font-medium flex items-center gap-1.5">
                    <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                    <span>
                      Verify a Tamil Nadu PIN code in your bag before checkout.
                    </span>
                  </p>
                )}
                <div className="grid grid-cols-2 gap-2.5 pt-1">
                  <Link
                    href="/cart"
                    onClick={closeCart}
                    className="btn btn-outline btn-sm w-full min-h-10"
                  >
                    View Bag
                  </Link>
                  {verifiedPincode ? (
                    <Link
                      href="/checkout"
                      onClick={closeCart}
                      className="btn btn-primary btn-sm w-full min-h-10"
                    >
                      Proceed to Buy
                    </Link>
                  ) : (
                    <Link
                      href="/cart"
                      onClick={closeCart}
                      className="btn btn-primary btn-sm w-full min-h-10"
                    >
                      Verify PIN
                    </Link>
                  )}
                </div>
                <Link
                  href="/shop"
                  onClick={closeCart}
                  className="block text-center text-[11px] font-medium tracking-[0.14em] uppercase text-[var(--iterate-ink-muted)] hover:text-[var(--iterate-burgundy)] transition-colors pt-1"
                >
                  Continue Shopping
                </Link>
              </div>
            )}
          </motion.aside>
        </div>
      )}
    </AnimatePresence>
  );
}
