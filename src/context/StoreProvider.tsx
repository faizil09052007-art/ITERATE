"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  useSyncExternalStore,
} from "react";
import { SITE_CONFIG } from "@/config/site";
import { useLiveSync } from "@/lib/hooks/useLiveSync";
import { getProductById } from "@/lib/services/catalog";
import { getVariantKey, getVariantStock } from "@/lib/format";
import {
  isSixDigitIndianPincodeFormat,
  PINCODE_MESSAGES,
  type VerifiedPincodeState,
} from "@/lib/pincode";
import type { CartItem, Product, ProductSize } from "@/types/product";

const STORAGE_KEYS = {
  cart: "iterate_phase1_cart_v1",
  wishlist: "iterate_phase1_wishlist_v1",
  verifiedPincode: "iterate_phase1_verified_pincode_v1",
  legacyProfile: "iterate_phase1_profile_v1",
} as const;

const EMPTY_CART: CartItem[] = [];
const EMPTY_WISHLIST: string[] = [];
const NO_VERIFIED_PINCODE: VerifiedPincodeState | null = null;

type Listener = () => void;
const listeners = new Set<Listener>();

function emitStoreChange() {
  for (const listener of listeners) {
    listener();
  }
}

function subscribeStore(listener: Listener) {
  listeners.add(listener);
  const onStorage = (e: StorageEvent) => {
    if (
      e.key === STORAGE_KEYS.cart ||
      e.key === STORAGE_KEYS.wishlist ||
      e.key === STORAGE_KEYS.verifiedPincode
    ) {
      cachedRaw.clear();
      listener();
    }
  };
  if (typeof window !== "undefined") {
    window.addEventListener("storage", onStorage);
  }
  return () => {
    listeners.delete(listener);
    if (typeof window !== "undefined") {
      window.removeEventListener("storage", onStorage);
    }
  };
}

const cachedRaw = new Map<string, { raw: string | null; parsed: unknown }>();

function getStorageArea(kind: "local" | "session"): Storage | null {
  if (typeof window === "undefined") return null;
  return kind === "session" ? window.sessionStorage : window.localStorage;
}

function readPersisted<T>(
  key: string,
  fallback: T,
  areaKind: "local" | "session" = "local"
): T {
  const storage = getStorageArea(areaKind);
  if (!storage) return fallback;
  const cacheKey = `${areaKind}:${key}`;
  try {
    const raw = storage.getItem(key);
    const hit = cachedRaw.get(cacheKey);
    if (hit && hit.raw === raw) {
      return hit.parsed as T;
    }
    const parsed = raw ? (JSON.parse(raw) as T) : fallback;
    cachedRaw.set(cacheKey, { raw, parsed });
    return parsed;
  } catch {
    return fallback;
  }
}

function writePersisted<T>(
  key: string,
  value: T,
  areaKind: "local" | "session" = "local"
) {
  const storage = getStorageArea(areaKind);
  if (!storage) return;
  const cacheKey = `${areaKind}:${key}`;
  try {
    if (value === null) {
      storage.removeItem(key);
      cachedRaw.set(cacheKey, { raw: null, parsed: value });
    } else {
      const raw = JSON.stringify(value);
      storage.setItem(key, raw);
      cachedRaw.set(cacheKey, { raw, parsed: value });
    }
    emitStoreChange();
  } catch {
    // Storage quota or private browsing guard
  }
}

const subscribeHydration = () => () => {};

export interface ToastMessage {
  id: string;
  message: string;
  tone: "default" | "success" | "error";
}

interface AddToCartInput {
  product: Product;
  colorId: string;
  size: ProductSize;
  quantity?: number;
  openDrawer?: boolean;
}

export interface PublicStoreSettings {
  storeName: string;
  tagline: string;
  contactPhone: string;
  whatsappNumber: string;
  instagramHandle: string;
  instagramUrl: string;
  freeShippingThresholdINR: number;
  standardShippingINR: number;
  districtShippingRates: Record<string, number>;
  orderDiscountThresholdINR: number;
  orderDiscountPercent: number;
  discountActive: boolean;
  announcements: string[];
  banners: Array<{
    id: string;
    title: string;
    description: string;
    offerText: string;
    imageUrl: string;
    linkUrl: string;
  }>;
}

const DEFAULT_PUBLIC_SETTINGS: PublicStoreSettings = {
  storeName: SITE_CONFIG.brand.name,
  tagline: SITE_CONFIG.brand.tagline,
  contactPhone: SITE_CONFIG.contact.phone,
  whatsappNumber: SITE_CONFIG.contact.whatsappNumber,
  instagramHandle: SITE_CONFIG.contact.instagramHandle,
  instagramUrl: SITE_CONFIG.contact.instagramHref,
  freeShippingThresholdINR: SITE_CONFIG.brand.freeShippingThresholdINR,
  standardShippingINR: SITE_CONFIG.brand.standardShippingINR,
  districtShippingRates: { ...SITE_CONFIG.brand.districtShippingRatesINR },
  orderDiscountThresholdINR: SITE_CONFIG.brand.orderDiscountThresholdINR,
  orderDiscountPercent: SITE_CONFIG.brand.orderDiscountPercent,
  discountActive: true,
  announcements: [...SITE_CONFIG.announcements],
  banners: [],
};

interface StoreContextValue {
  isHydrated: boolean;
  catalogProducts: Product[];
  storeSettings: PublicStoreSettings;
  cart: CartItem[];
  cartCount: number;
  cartSubtotal: number;
  verifiedPincode: VerifiedPincodeState | null;
  setVerifiedPincode: (next: VerifiedPincodeState | null) => void;
  clearVerifiedPincode: () => void;
  isCartOpen: boolean;
  openCart: () => void;
  closeCart: () => void;
  addToCart: (
    input: AddToCartInput
  ) => Promise<{ ok: boolean; reason?: string }>;
  removeFromCart: (key: string) => void;
  updateCartQuantity: (key: string, nextQuantity: number) => void;
  clearCart: (silent?: boolean) => void;
  wishlistIds: string[];
  wishlistCount: number;
  isInWishlist: (productId: string) => boolean;
  toggleWishlist: (productId: string, productName?: string) => void;
  removeFromWishlist: (productId: string) => void;
  quickViewProduct: Product | null;
  openQuickView: (product: Product) => void;
  closeQuickView: () => void;
  toasts: ToastMessage[];
  notify: (message: string, tone?: ToastMessage["tone"]) => void;
  dismissToast: (id: string) => void;
}

const StoreContext = createContext<StoreContextValue | null>(null);

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const isHydrated = useSyncExternalStore(
    subscribeHydration,
    () => true,
    () => false
  );

  const cart = useSyncExternalStore(
    subscribeStore,
    () => readPersisted<CartItem[]>(STORAGE_KEYS.cart, EMPTY_CART),
    () => EMPTY_CART
  );

  const wishlistIds = useSyncExternalStore(
    subscribeStore,
    () => readPersisted<string[]>(STORAGE_KEYS.wishlist, EMPTY_WISHLIST),
    () => EMPTY_WISHLIST
  );

  const verifiedPincode = useSyncExternalStore(
    subscribeStore,
    () =>
      readPersisted<VerifiedPincodeState | null>(
        STORAGE_KEYS.verifiedPincode,
        NO_VERIFIED_PINCODE,
        "session"
      ),
    () => NO_VERIFIED_PINCODE
  );

  const [catalogProducts, setCatalogProducts] = useState<Product[]>([]);
  const [storeSettings, setStoreSettings] = useState<PublicStoreSettings>(
    DEFAULT_PUBLIC_SETTINGS
  );
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [quickViewProduct, setQuickViewProduct] = useState<Product | null>(
    null
  );
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const notify = useCallback(
    (message: string, tone: ToastMessage["tone"] = "default") => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      setToasts((prev) => [...prev.slice(-2), { id, message, tone }]);
      window.setTimeout(() => {
        dismissToast(id);
      }, 2600);
    },
    [dismissToast]
  );

  // Purge legacy PII & any persisted localStorage PIN key so closed/reopened browsers always start fresh
  useEffect(() => {
    let cancelled = false;
    try {
      window.localStorage.removeItem(STORAGE_KEYS.legacyProfile);
      window.localStorage.removeItem(STORAGE_KEYS.verifiedPincode);
    } catch {
      // Ignore storage access errors
    }

    const persistedPin = readPersisted<VerifiedPincodeState | null>(
      STORAGE_KEYS.verifiedPincode,
      NO_VERIFIED_PINCODE,
      "session"
    );
    if (persistedPin) {
      if (
        !isSixDigitIndianPincodeFormat(persistedPin.pincode) ||
        persistedPin.state !== "TAMIL NADU" ||
        !persistedPin.verificationToken
      ) {
        writePersisted(STORAGE_KEYS.verifiedPincode, NO_VERIFIED_PINCODE, "session");
      } else {
        fetch("/api/shipping/pincode", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ pincode: persistedPin.pincode }),
        })
          .then((r) => r.json().catch(() => null))
          .then((json) => {
            if (cancelled || !json) return;
            // Do not resurrect a key that was cleared while the request was in flight
            const currentRaw = window.sessionStorage.getItem(
              STORAGE_KEYS.verifiedPincode
            );
            if (!currentRaw) return;
            if (!json.ok || !json.data?.serviceable) {
              writePersisted(STORAGE_KEYS.verifiedPincode, NO_VERIFIED_PINCODE, "session");
            } else if (json.data?.verificationToken) {
              const localities: string[] = Array.isArray(json.data.localities)
                ? json.data.localities
                : [];
              const keepExistingLocality =
                persistedPin.locality &&
                localities.some(
                  (loc) =>
                    loc.toLowerCase() === persistedPin.locality.toLowerCase()
                )
                  ? persistedPin.locality
                  : json.data.locality || persistedPin.district;
              writePersisted(
                STORAGE_KEYS.verifiedPincode,
                {
                  pincode: json.data.pincode,
                  state: "TAMIL NADU",
                  district: json.data.district || persistedPin.district,
                  locality: keepExistingLocality,
                  localities,
                  shippingCharge: Number(json.data.shippingCharge ?? 49),
                  isFreeShipping: Boolean(json.data.isFreeShipping),
                  verificationToken: json.data.verificationToken,
                  verifiedAt: Date.now(),
                },
                "session"
              );
            }
          })
          .catch(() => {});
      }
    }

    fetch("/api/products", { cache: "no-store" })
      .then((r) => r.json())
      .then((json) => {
        if (!cancelled && json?.ok && Array.isArray(json.data?.products)) {
          setCatalogProducts(json.data.products);
        }
      })
      .catch(() => {});

    fetch("/api/settings/public", { cache: "no-store" })
      .then((r) => r.json())
      .then((json: { ok?: boolean; data?: PublicStoreSettings }) => {
        if (!cancelled && json?.ok && json.data) {
          setStoreSettings(json.data);
        }
      })
      .catch(() => {});

    return () => {
      cancelled = true;
    };
  }, []);

  const refreshCatalogFromServer = useCallback(() => {
    fetch("/api/products", { cache: "no-store" })
      .then((r) => r.json())
      .then((json: { ok?: boolean; data?: { products?: Product[] } }) => {
        if (json?.ok && Array.isArray(json.data?.products)) {
          const nextProducts = json.data.products;
          setCatalogProducts(nextProducts);
          setQuickViewProduct((prev) =>
            prev ? nextProducts.find((p) => p.id === prev.id) ?? null : null
          );
        }
      })
      .catch(() => {});
  }, []);

  const refreshSettingsFromServer = useCallback(() => {
    fetch("/api/settings/public", { cache: "no-store" })
      .then((r) => r.json())
      .then((json: { ok?: boolean; data?: PublicStoreSettings }) => {
        if (json?.ok && json.data) {
          setStoreSettings(json.data);
        }
      })
      .catch(() => {});
  }, []);

  useLiveSync(
    "/api/live/version",
    useCallback(
      (changedScopes: string[]) => {
        if (
          changedScopes.includes("catalog") ||
          changedScopes.includes("stock")
        ) {
          refreshCatalogFromServer();
        }
        if (changedScopes.includes("settings")) {
          refreshSettingsFromServer();
        }
      },
      [refreshCatalogFromServer, refreshSettingsFromServer]
    ),
    { intervalMs: 2000, enabled: isHydrated }
  );

  const setVerifiedPincode = useCallback(
    (next: VerifiedPincodeState | null) => {
      writePersisted(STORAGE_KEYS.verifiedPincode, next, "session");
    },
    []
  );

  const clearVerifiedPincode = useCallback(() => {
    writePersisted(STORAGE_KEYS.verifiedPincode, NO_VERIFIED_PINCODE, "session");
  }, []);

  const openCart = useCallback(() => setIsCartOpen(true), []);
  const closeCart = useCallback(() => setIsCartOpen(false), []);

  const addToCart = useCallback(
    async ({
      product,
      colorId,
      size,
      quantity = 1,
      openDrawer = true,
    }: AddToCartInput): Promise<{ ok: boolean; reason?: string }> => {
      const persistedPin = readPersisted<VerifiedPincodeState | null>(
        STORAGE_KEYS.verifiedPincode,
        NO_VERIFIED_PINCODE,
        "session"
      );
      if (
        !persistedPin ||
        !isSixDigitIndianPincodeFormat(persistedPin.pincode) ||
        persistedPin.state !== "TAMIL NADU" ||
        !persistedPin.verificationToken
      ) {
        const reason = PINCODE_MESSAGES.checkRequired;
        notify(reason, "error");
        return { ok: false, reason };
      }

      const color = product.colors.find((c) => c.id === colorId);
      if (!color) {
        const reason = "Please select an available colour.";
        notify(reason, "error");
        return { ok: false, reason };
      }

      if (!product.sizes.includes(size)) {
        const reason = "Please select an available size.";
        notify(reason, "error");
        return { ok: false, reason };
      }

      if (!Number.isInteger(quantity) || quantity < 1) {
        const reason = "Please select a valid quantity (at least 1).";
        notify(reason, "error");
        return { ok: false, reason };
      }

      const availableStock = getVariantStock(product, colorId, size);
      if (product.status === "sold_out" || availableStock <= 0) {
        const reason = `${product.name} in ${color.name} (${size}) is currently out of stock.`;
        notify(reason, "error");
        return { ok: false, reason };
      }

      const key = `${product.id}:${getVariantKey(colorId, size)}`;
      const currentCart = readPersisted<CartItem[]>(
        STORAGE_KEYS.cart,
        EMPTY_CART
      );
      const existing = currentCart.find((item) => item.key === key);
      const currentQty = existing?.quantity ?? 0;
      const desiredQty = currentQty + quantity;

      if (desiredQty > availableStock) {
        const reason = `Only ${availableStock} unit${
          availableStock === 1 ? "" : "s"
        } available in ${color.name} / Size ${size}.`;
        notify(reason, "error");
        return { ok: false, reason };
      }

      const nextCart: CartItem[] = existing
        ? currentCart.map((i) =>
            i.key === key
              ? { ...i, quantity: i.quantity + quantity, maxStock: availableStock }
              : i
          )
        : [
            ...currentCart,
            {
              key,
              productId: product.id,
              slug: product.slug,
              name: product.name,
              category: product.category,
              price: product.price,
              originalPrice: product.originalPrice,
              colorId: color.id,
              colorName: color.name,
              colorHex: color.hex,
              size,
              quantity,
              maxStock: availableStock,
              image: color.images[0] ?? product.images[0],
            },
          ];

      writePersisted(STORAGE_KEYS.cart, nextCart);
      if (openDrawer) {
        setIsCartOpen(true);
      } else {
        notify(`Added ${product.name} (${size}) to your bag`, "success");
      }
      return { ok: true };
    },
    [notify]
  );

  const removeFromCart = useCallback(
    (key: string) => {
      const currentCart = readPersisted<CartItem[]>(
        STORAGE_KEYS.cart,
        EMPTY_CART
      );
      writePersisted(
        STORAGE_KEYS.cart,
        currentCart.filter((item) => item.key !== key)
      );
      notify("Item removed from bag");
    },
    [notify]
  );

  const updateCartQuantity = useCallback(
    (key: string, nextQuantity: number) => {
      const currentCart = readPersisted<CartItem[]>(
        STORAGE_KEYS.cart,
        EMPTY_CART
      );
      if (nextQuantity <= 0) {
        writePersisted(
          STORAGE_KEYS.cart,
          currentCart.filter((item) => item.key !== key)
        );
        return;
      }

      const nextCart = currentCart.map((item) => {
        if (item.key !== key) return item;
        const product =
          catalogProducts.find((p) => p.id === item.productId) ??
          getProductById(item.productId);
        const maxStock = product
          ? getVariantStock(product, item.colorId, item.size)
          : item.maxStock ?? nextQuantity;
        const clamped = Math.min(nextQuantity, Math.max(1, maxStock));
        if (nextQuantity > maxStock && maxStock > 0) {
          notify(
            `Maximum available stock reached (${maxStock} left).`,
            "error"
          );
        }
        return { ...item, quantity: clamped, maxStock };
      });
      writePersisted(STORAGE_KEYS.cart, nextCart);
    },
    [catalogProducts, notify]
  );

  const clearCart = useCallback(
    (silent = false) => {
      writePersisted(STORAGE_KEYS.cart, EMPTY_CART);
      writePersisted(STORAGE_KEYS.verifiedPincode, NO_VERIFIED_PINCODE, "session");
      if (!silent) {
        notify("Shopping bag cleared");
      }
    },
    [notify]
  );

  const isInWishlist = useCallback(
    (productId: string) => wishlistIds.includes(productId),
    [wishlistIds]
  );

  const toggleWishlist = useCallback(
    (productId: string, productName?: string) => {
      const current = readPersisted<string[]>(
        STORAGE_KEYS.wishlist,
        EMPTY_WISHLIST
      );
      const exists = current.includes(productId);
      const next = exists
        ? current.filter((id) => id !== productId)
        : [...current, productId];
      writePersisted(STORAGE_KEYS.wishlist, next);
      notify(
        exists
          ? `${productName ?? "Piece"} removed from wishlist`
          : `${productName ?? "Piece"} saved to wishlist`,
        exists ? "default" : "success"
      );
    },
    [notify]
  );

  const removeFromWishlist = useCallback(
    (productId: string) => {
      const current = readPersisted<string[]>(
        STORAGE_KEYS.wishlist,
        EMPTY_WISHLIST
      );
      writePersisted(
        STORAGE_KEYS.wishlist,
        current.filter((id) => id !== productId)
      );
      notify("Removed from wishlist");
    },
    [notify]
  );

  const openQuickView = useCallback((product: Product) => {
    setQuickViewProduct(product);
  }, []);

  const closeQuickView = useCallback(() => {
    setQuickViewProduct(null);
  }, []);

  const cartCount = useMemo(
    () => cart.reduce((sum, item) => sum + item.quantity, 0),
    [cart]
  );

  const cartSubtotal = useMemo(
    () => cart.reduce((sum, item) => sum + item.price * item.quantity, 0),
    [cart]
  );

  const value = useMemo<StoreContextValue>(
    () => ({
      isHydrated,
      catalogProducts,
      storeSettings,
      cart,
      cartCount,
      cartSubtotal,
      verifiedPincode,
      setVerifiedPincode,
      clearVerifiedPincode,
      isCartOpen,
      openCart,
      closeCart,
      addToCart,
      removeFromCart,
      updateCartQuantity,
      clearCart,
      wishlistIds,
      wishlistCount: wishlistIds.length,
      isInWishlist,
      toggleWishlist,
      removeFromWishlist,
      quickViewProduct,
      openQuickView,
      closeQuickView,
      toasts,
      notify,
      dismissToast,
    }),
    [
      isHydrated,
      catalogProducts,
      storeSettings,
      cart,
      cartCount,
      cartSubtotal,
      verifiedPincode,
      setVerifiedPincode,
      clearVerifiedPincode,
      isCartOpen,
      openCart,
      closeCart,
      addToCart,
      removeFromCart,
      updateCartQuantity,
      clearCart,
      wishlistIds,
      isInWishlist,
      toggleWishlist,
      removeFromWishlist,
      quickViewProduct,
      openQuickView,
      closeQuickView,
      toasts,
      notify,
      dismissToast,
    ]
  );

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useStore() {
  const ctx = useContext(StoreContext);
  if (!ctx) {
    throw new Error("useStore must be used inside StoreProvider");
  }
  return ctx;
}
