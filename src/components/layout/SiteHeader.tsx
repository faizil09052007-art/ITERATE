"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import {
  ChevronDown,
  Heart,
  Menu,
  MessageCircle,
  Phone,
  Search,
  ShoppingBag,
  X,
} from "lucide-react";
import { IterateLogo } from "@/components/brand/IterateLogo";
import { InstagramIcon } from "@/components/brand/SocialIcons";
import { SITE_CONFIG } from "@/config/site";
import { useStore } from "@/context/StoreProvider";
import {
  formatINR,
  getDisplayOriginalPrice,
  PRODUCT_DISCOUNT_LABEL,
} from "@/lib/format";
import { searchProducts } from "@/lib/services/catalog";

function HeaderNavLinks({
  onNavigate,
  mobile = false,
}: {
  onNavigate?: () => void;
  mobile?: boolean;
}) {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const currentCategory = searchParams.get("category");

  const isNavActive = (href: string, category?: string) => {
    if (category) {
      return pathname === "/shop" && currentCategory === category;
    }
    if (href === "/shop") {
      return pathname === "/shop" && !currentCategory;
    }
    return pathname === href;
  };

  return (
    <ul
      className={
        mobile
          ? "flex flex-col divide-y divide-[var(--iterate-border)]"
          : "hidden xl:flex items-center gap-7"
      }
    >
      {SITE_CONFIG.navigation.map((item) => {
        const active = isNavActive(item.href, item.category);
        return (
          <li key={item.label}>
            <Link
              href={item.href}
              onClick={onNavigate}
              className={
                mobile
                  ? `flex items-center justify-between py-4 text-sm font-medium tracking-[0.16em] uppercase transition-colors ${
                      active
                        ? "text-[var(--iterate-burgundy)]"
                        : "text-[var(--iterate-ink)] hover:text-[var(--iterate-burgundy)]"
                    }`
                  : `group relative inline-flex items-center py-2 text-[11px] font-semibold tracking-[0.2em] uppercase transition-colors ${
                      active
                        ? "text-[var(--iterate-ink)]"
                        : "text-[var(--iterate-ink-muted)] hover:text-[var(--iterate-ink)]"
                    }`
              }
            >
              <span>{item.label}</span>
              {!mobile && (
                <span
                  className={`absolute inset-x-0 bottom-0 h-[1.5px] bg-[var(--iterate-burgundy)] transition-transform duration-300 origin-left ${
                    active ? "scale-x-100" : "scale-x-0 group-hover:scale-x-100"
                  }`}
                />
              )}
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

export function SiteHeader() {
  const router = useRouter();
  const { cartCount, wishlistCount, isHydrated, catalogProducts } = useStore();

  const [searchQuery, setSearchQuery] = useState("");
  const [searchFocused, setSearchFocused] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false);
  const [contactHoverOpen, setContactHoverOpen] = useState(false);

  const searchContainerRef = useRef<HTMLDivElement>(null);
  const contactMenuRef = useRef<HTMLDivElement>(null);

  const suggestions = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return [];
    if (catalogProducts.length > 0) {
      return catalogProducts
        .filter((p) =>
          [p.name, p.subtitle, p.category, p.fabric, ...p.colors.map((c) => c.name)]
            .join(" ")
            .toLowerCase()
            .includes(q)
        )
        .slice(0, 5);
    }
    return searchProducts(searchQuery).slice(0, 5);
  }, [catalogProducts, searchQuery]);

  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      if (
        searchContainerRef.current &&
        !searchContainerRef.current.contains(e.target as Node)
      ) {
        setSearchFocused(false);
      }
      if (
        contactMenuRef.current &&
        !contactMenuRef.current.contains(e.target as Node)
      ) {
        setContactHoverOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setSearchFocused(false);
        setContactHoverOpen(false);
        setMobileMenuOpen(false);
      }
    };
    document.addEventListener("mousedown", onDocClick);
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onDocClick);
      window.removeEventListener("keydown", onKeyDown);
    };
  }, []);

  const submitSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const q = searchQuery.trim();
    setSearchFocused(false);
    setMobileSearchOpen(false);
    if (q) {
      router.push(`/search?q=${encodeURIComponent(q)}`);
    } else {
      router.push("/search");
    }
  };

  return (
    <header className="site-header sticky top-0 z-40">
      <div className="site-header-bar bg-[var(--iterate-bg)]/95 backdrop-blur-md border-b border-[var(--iterate-border)]">
        <div className="it-container h-14 sm:h-16 flex items-center justify-between gap-2 sm:gap-5">
          {/* LEFT: Mobile Menu + Brand Logo + Primary Nav */}
          <div className="flex items-center gap-2 sm:gap-4 lg:gap-9">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open navigation menu"
              aria-expanded={mobileMenuOpen}
              className="xl:hidden it-icon-btn -ml-2"
            >
              <Menu className="w-5 h-5" />
            </button>

            <Link
              href="/"
              aria-label="THE ITERATE Home"
              className="shrink-0 flex items-center"
            >
              <span className="hidden sm:inline-flex">
                <IterateLogo variant="horizontal" size="md" priority />
              </span>
              <span className="sm:hidden inline-flex items-center">
                <IterateLogo variant="horizontal" size="sm" priority />
              </span>
            </Link>

            <nav aria-label="Primary">
              <React.Suspense fallback={<div className="hidden xl:block w-80" />}>
                <HeaderNavLinks />
              </React.Suspense>
            </nav>
          </div>

          {/* CENTER: Search Bar */}
          <div
            ref={searchContainerRef}
            className="hidden md:block relative flex-1 max-w-xs lg:max-w-sm"
          >
            <form onSubmit={submitSearch} role="search" aria-label="Catalog search">
              <label htmlFor="header-search-input" className="visually-hidden">
                Search shirts, pants, and t-shirts
              </label>
              <div className="relative flex items-center">
                <Search className="w-4 h-4 text-[var(--iterate-ink-subtle)] absolute left-3 pointer-events-none" />
                <input
                  id="header-search-input"
                  type="search"
                  value={searchQuery}
                  onFocus={() => setSearchFocused(true)}
                  onChange={(e) => {
                    setSearchQuery(e.target.value);
                    setSearchFocused(true);
                  }}
                  placeholder="Search shirts, pants, tees..."
                  className="w-full h-9 pl-9 pr-8 bg-[var(--iterate-surface)] border border-[var(--iterate-border-strong)] focus:border-[var(--iterate-charcoal)] text-xs text-[var(--iterate-ink)] placeholder:text-[var(--iterate-ink-subtle)] outline-none transition-colors"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery("")}
                    aria-label="Clear search query"
                    className="absolute right-2 p-1 text-[var(--iterate-ink-subtle)] hover:text-[var(--iterate-ink)] cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </form>

            {searchFocused && searchQuery.trim().length > 0 && (
              <div className="absolute left-0 right-0 top-full mt-2 bg-[var(--iterate-surface)] border border-[var(--iterate-border-strong)] shadow-xl z-50">
                {suggestions.length > 0 ? (
                  <div>
                    <ul className="divide-y divide-[var(--iterate-border)]">
                      {suggestions.map((item) => (
                        <li key={item.id}>
                          <Link
                            href={`/product/${item.slug}`}
                            onClick={() => setSearchFocused(false)}
                            className="flex items-center gap-3 p-3 hover:bg-[var(--iterate-beige-soft)] transition-colors"
                          >
                            <div className="relative w-10 h-13 shrink-0 bg-[var(--iterate-surface-alt)] border border-[var(--iterate-border)]">
                              <Image
                                src={item.images[0]}
                                alt={item.name}
                                fill
                                sizes="40px"
                                className="object-cover object-top"
                              />
                            </div>
                            <div className="min-w-0 flex-1">
                              <p className="text-xs font-semibold truncate text-[var(--iterate-ink)]">
                                {item.name}
                              </p>
                              <p className="text-[11px] text-[var(--iterate-ink-subtle)] capitalize flex items-baseline gap-1.5 flex-wrap mt-0.5">
                                <span>{item.category.replace("-", " ")}</span>
                                <span>·</span>
                                <span className="tabular-price font-semibold text-[var(--iterate-ink)]">
                                  {formatINR(item.price)}
                                </span>
                                <span className="tabular-price line-through text-[10px]">
                                  {formatINR(getDisplayOriginalPrice(item.price))}
                                </span>
                                <span className="text-[9px] font-semibold uppercase text-[var(--iterate-burgundy)]">
                                  {PRODUCT_DISCOUNT_LABEL}
                                </span>
                              </p>
                            </div>
                          </Link>
                        </li>
                      ))}
                    </ul>
                    <button
                      type="button"
                      onClick={submitSearch}
                      className="w-full py-2.5 text-[11px] font-semibold tracking-[0.16em] uppercase bg-[var(--iterate-sand)] hover:bg-[var(--iterate-charcoal)] hover:text-[var(--iterate-sand)] text-[var(--iterate-ink)] border-t border-[var(--iterate-border-strong)] transition-colors cursor-pointer"
                    >
                      View all results for &ldquo;{searchQuery.trim()}&rdquo;
                    </button>
                  </div>
                ) : (
                  <div className="p-4 text-center">
                    <p className="text-xs text-[var(--iterate-ink-muted)]">
                      No garments matching &ldquo;{searchQuery.trim()}&rdquo;.
                    </p>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* RIGHT: Contact → Wishlist → Cart */}
          <div className="flex items-center gap-0.5 sm:gap-1.5">
            {/* Mobile Search Toggle */}
            <button
              type="button"
              onClick={() => setMobileSearchOpen((v) => !v)}
              aria-label="Toggle search"
              className="md:hidden it-icon-btn"
            >
              <Search className="w-[19px] h-[19px]" />
            </button>

            {/* 1. CONTACT ICON WITH HOVER DROPDOWN */}
            <div
              ref={contactMenuRef}
              className="relative hidden sm:block"
              onMouseEnter={() => setContactHoverOpen(true)}
              onMouseLeave={() => setContactHoverOpen(false)}
            >
              <Link
                href="/contact"
                aria-label="Contact options"
                aria-expanded={contactHoverOpen}
                className="inline-flex items-center gap-1 h-10 px-2 text-[var(--iterate-ink)] hover:text-[var(--iterate-burgundy)] transition-colors"
              >
                <Phone className="w-[18px] h-[18px]" />
                <ChevronDown className="w-3 h-3 opacity-60" />
              </Link>

              {contactHoverOpen && (
                <div className="absolute right-0 top-full pt-1.5 z-50">
                  <div className="w-72 bg-[var(--iterate-surface)] border border-[var(--iterate-border-strong)] shadow-xl p-2">
                    <p className="px-3 py-2 text-[10px] font-semibold tracking-[0.18em] uppercase text-[var(--iterate-ink-muted)] border-b border-[var(--iterate-border)] mb-1">
                      Connect With THE ITERATE
                    </p>

                    <a
                      href={SITE_CONFIG.contact.phoneHref}
                      onClick={() => setContactHoverOpen(false)}
                      className="flex items-start gap-3 px-3 py-2.5 hover:bg-[var(--iterate-beige-soft)] transition-colors"
                    >
                      <Phone className="w-4 h-4 text-[var(--iterate-burgundy)] mt-0.5 shrink-0" />
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-[var(--iterate-ink)]">
                          Contact Number
                        </p>
                        <p className="text-[11px] text-[var(--iterate-ink-muted)] truncate">
                          {SITE_CONFIG.contact.phone}
                        </p>
                      </div>
                    </a>

                    <a
                      href={SITE_CONFIG.contact.whatsappHref}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={() => setContactHoverOpen(false)}
                      className="flex items-start gap-3 px-3 py-2.5 hover:bg-[var(--iterate-beige-soft)] transition-colors"
                    >
                      <MessageCircle className="w-4 h-4 text-[var(--iterate-burgundy)] mt-0.5 shrink-0" />
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-[var(--iterate-ink)]">
                          WhatsApp Direct Chat
                        </p>
                        <p className="text-[11px] text-[var(--iterate-ink-muted)] truncate">
                          {SITE_CONFIG.contact.whatsappNumber}
                        </p>
                      </div>
                    </a>

                    <a
                      href={SITE_CONFIG.contact.instagramHref}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={() => setContactHoverOpen(false)}
                      className="flex items-start gap-3 px-3 py-2.5 hover:bg-[var(--iterate-beige-soft)] transition-colors"
                    >
                      <InstagramIcon className="w-4 h-4 text-[var(--iterate-burgundy)] mt-0.5 shrink-0" />
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-[var(--iterate-ink)]">
                          Instagram
                        </p>
                        <p className="text-[11px] text-[var(--iterate-ink-muted)] truncate">
                          {SITE_CONFIG.contact.instagramHandle}
                        </p>
                      </div>
                    </a>
                  </div>
                </div>
              )}
            </div>

            {/* 2. WISHLIST ICON -> navigates directly to /wishlist */}
            <Link
              href="/wishlist"
              aria-label={`Wishlist (${isHydrated ? wishlistCount : 0} items)`}
              className="it-icon-btn"
            >
              <Heart className="w-[19px] h-[19px]" />
              {isHydrated && wishlistCount > 0 && (
                <span className="it-badge bg-[var(--iterate-charcoal)] text-[var(--iterate-sand)]">
                  {wishlistCount}
                </span>
              )}
            </Link>

            {/* 3. CART ICON -> navigates directly to /cart */}
            <Link
              href="/cart"
              aria-label={`Shopping cart (${isHydrated ? cartCount : 0} items)`}
              className="it-icon-btn"
            >
              <ShoppingBag className="w-[19px] h-[19px]" />
              {isHydrated && cartCount > 0 && (
                <span className="it-badge">{cartCount}</span>
              )}
            </Link>
          </div>
        </div>
      </div>

      {/* Mobile Expandable Search Bar */}
      <AnimatePresence>
        {mobileSearchOpen && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="md:hidden border-b border-[var(--iterate-border)] bg-[var(--iterate-surface)] overflow-hidden"
          >
            <form onSubmit={submitSearch} className="p-3 flex gap-2">
              <label htmlFor="mobile-search-input" className="visually-hidden">
                Search THE ITERATE catalog
              </label>
              <input
                id="mobile-search-input"
                type="search"
                autoFocus
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search shirts, pants, tees..."
                className="flex-1 h-11 px-3 bg-[var(--iterate-bg)] border border-[var(--iterate-border-strong)] text-base sm:text-xs text-[var(--iterate-ink)] placeholder:text-[var(--iterate-ink-subtle)] outline-none"
              />
              <button
                type="submit"
                className="px-5 rounded-full bg-[var(--iterate-burgundy)]/90 text-[var(--iterate-sand)] border border-[rgb(232_210_181/0.3)] backdrop-blur-md shadow-[inset_0_1px_1px_rgba(255,255,255,0.35),0_4px_12px_rgba(89,9,7,0.2)] text-xs font-semibold tracking-[0.16em] uppercase cursor-pointer"
              >
                Go
              </button>
            </form>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Mobile Navigation Drawer */}
      <AnimatePresence>
        {mobileMenuOpen && (
          <div
            className="fixed inset-0 z-50 xl:hidden flex"
            role="dialog"
            aria-modal="true"
            aria-label="Mobile navigation"
          >
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setMobileMenuOpen(false)}
              className="fixed inset-0 bg-[rgb(37_35_33/0.6)] backdrop-blur-[2px]"
            />
            <motion.nav
              aria-label="Mobile"
              initial={{ x: "-100%" }}
              animate={{ x: 0 }}
              exit={{ x: "-100%" }}
              transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
              className="relative z-10 w-[min(86vw,340px)] bg-[var(--iterate-bg)] h-dvh flex flex-col justify-between border-r border-[var(--iterate-border-strong)] p-5 pb-8 sm:p-6 sm:pb-8 overflow-y-auto"
            >
              <div>
                <div className="flex items-center justify-between pb-5 border-b border-[var(--iterate-border)]">
                  <IterateLogo variant="horizontal" size="sm" />
                  <button
                    type="button"
                    onClick={() => setMobileMenuOpen(false)}
                    aria-label="Close navigation menu"
                    className="p-2 text-[var(--iterate-ink-muted)] hover:text-[var(--iterate-ink)] cursor-pointer"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>

                <form
                  onSubmit={(e) => {
                    submitSearch(e);
                    setMobileMenuOpen(false);
                  }}
                  role="search"
                  aria-label="Mobile drawer search"
                  className="md:hidden mt-4 flex gap-2"
                >
                  <label htmlFor="drawer-search-input" className="visually-hidden">
                    Search THE ITERATE catalog
                  </label>
                  <input
                    id="drawer-search-input"
                    type="search"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search shirts, pants, tees..."
                    className="flex-1 min-w-0 h-11 px-3 bg-[var(--iterate-surface)] border border-[var(--iterate-border-strong)] text-base text-[var(--iterate-ink)] placeholder:text-[var(--iterate-ink-subtle)] outline-none"
                  />
                  <button
                    type="submit"
                    className="px-4 h-11 rounded-full bg-[var(--iterate-burgundy)]/90 text-[var(--iterate-sand)] border border-[rgb(232_210_181/0.3)] backdrop-blur-md shadow-[inset_0_1px_1px_rgba(255,255,255,0.35),0_4px_12px_rgba(89,9,7,0.2)] text-xs font-semibold tracking-[0.14em] uppercase shrink-0 cursor-pointer"
                  >
                    Go
                  </button>
                </form>

                <div className="mt-4">
                  <React.Suspense fallback={null}>
                    <HeaderNavLinks
                      mobile
                      onNavigate={() => setMobileMenuOpen(false)}
                    />
                  </React.Suspense>
                </div>

                <div className="mt-6 pt-5 border-t border-[var(--iterate-border)] space-y-2 text-xs">
                  <Link
                    href="/wishlist"
                    onClick={() => setMobileMenuOpen(false)}
                    className="flex items-center gap-2.5 py-2.5 text-[var(--iterate-ink)] hover:text-[var(--iterate-burgundy)] transition-colors"
                  >
                    <Heart className="w-4 h-4" />
                    <span>Wishlist ({wishlistCount})</span>
                  </Link>
                  <Link
                    href="/cart"
                    onClick={() => setMobileMenuOpen(false)}
                    className="flex items-center gap-2.5 py-2.5 text-[var(--iterate-ink)] hover:text-[var(--iterate-burgundy)] transition-colors"
                  >
                    <ShoppingBag className="w-4 h-4" />
                    <span>Cart ({cartCount})</span>
                  </Link>
                </div>
              </div>

              <div className="pt-5 border-t border-[var(--iterate-border)] space-y-3 text-[11px] text-[var(--iterate-ink-muted)]">
                <p className="uppercase tracking-[0.18em] font-semibold text-[var(--iterate-ink)]">
                  Connect With Us
                </p>
                <a
                  href={SITE_CONFIG.contact.phoneHref}
                  className="flex items-center gap-2.5 hover:text-[var(--iterate-burgundy)] transition-colors"
                >
                  <Phone className="w-3.5 h-3.5 text-[var(--iterate-burgundy)]" />
                  <span>{SITE_CONFIG.contact.phone}</span>
                </a>
                <a
                  href={SITE_CONFIG.contact.whatsappHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-2.5 hover:text-[var(--iterate-burgundy)] transition-colors"
                >
                  <MessageCircle className="w-3.5 h-3.5 text-[var(--iterate-burgundy)]" />
                  <span>WhatsApp: {SITE_CONFIG.contact.whatsappNumber}</span>
                </a>
                <a
                  href={SITE_CONFIG.contact.instagramHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-2.5 hover:text-[var(--iterate-burgundy)] transition-colors"
                >
                  <InstagramIcon className="w-3.5 h-3.5 text-[var(--iterate-burgundy)]" />
                  <span>Instagram: {SITE_CONFIG.contact.instagramHandle}</span>
                </a>
              </div>
            </motion.nav>
          </div>
        )}
      </AnimatePresence>
    </header>
  );
}
