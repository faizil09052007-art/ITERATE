"use client";

import React from "react";
import { usePathname } from "next/navigation";
import { AnnouncementBar } from "@/components/layout/AnnouncementBar";
import { CartDrawer } from "@/components/cart/CartDrawer";
import { SiteFooter } from "@/components/layout/SiteFooter";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { QuickViewModal } from "@/components/product/QuickViewModal";
import { MotionProvider } from "@/components/ui/MotionPrimitives";
import { ToastRegion } from "@/components/ui/ToastRegion";
import { StoreProvider } from "@/context/StoreProvider";

export function StorefrontShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();

  if (pathname?.startsWith("/admin")) {
    return <>{children}</>;
  }

  return (
    <MotionProvider>
      <StoreProvider>
        <a
          href="#content"
          className="visually-hidden focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:bg-[var(--iterate-charcoal)] focus:text-[var(--iterate-sand)] focus:px-4 focus:py-2 focus:text-xs focus:tracking-widest focus:uppercase"
        >
          Skip to main content
        </a>
        <AnnouncementBar />
        <SiteHeader />
        <main id="content" tabIndex={-1} className="flex-1">
          {children}
        </main>
        <SiteFooter />
        <CartDrawer />
        <QuickViewModal />
        <ToastRegion />
      </StoreProvider>
    </MotionProvider>
  );
}
