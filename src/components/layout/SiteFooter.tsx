import React from "react";
import Link from "next/link";
import { ArrowUpRight, Mail, MessageCircle, Phone } from "lucide-react";
import { IterateLogo } from "@/components/brand/IterateLogo";
import { InstagramIcon } from "@/components/brand/SocialIcons";
import { SITE_CONFIG } from "@/config/site";

export function SiteFooter() {
  return (
    <footer className="bg-[var(--iterate-charcoal)] text-[var(--iterate-sand)] border-t border-[var(--iterate-charcoal)]">
      <div className="it-container pt-10 pb-8 sm:pt-20 sm:pb-12">
        <div className="grid grid-cols-2 md:grid-cols-2 lg:grid-cols-12 gap-x-6 gap-y-8 lg:gap-8">
          {/* Brand Lockup & Philosophy */}
          <div className="col-span-2 md:col-span-1 lg:col-span-4 space-y-4 sm:space-y-5">
            <Link
              href="/"
              aria-label="THE ITERATE Home"
              className="inline-block"
            >
              <IterateLogo variant="lockup" size="md" tone="sand" />
            </Link>
            <p className="font-editorial text-xl sm:text-2xl text-[var(--iterate-sand)] leading-snug max-w-xs">
              Every detail refined. Every style made meaningful.
            </p>
            <p className="text-xs text-[var(--iterate-on-dark-muted)] leading-relaxed max-w-xs">
              Contemporary menswear shaped around natural fibers, measured
              proportions, and a restrained three-tone wardrobe palette.
            </p>
          </div>

          {/* Shop Categories */}
          <div className="col-span-1 lg:col-span-2">
            <h2 className="text-[11px] font-semibold tracking-[0.22em] uppercase text-[var(--iterate-on-dark-muted)] mb-3.5 sm:mb-5">
              Shop
            </h2>
            <ul className="space-y-2.5 sm:space-y-3 text-xs text-[var(--iterate-sand)]">
              {SITE_CONFIG.footer.shopLinks.map((link) => (
                <li key={link.href}>
                  <Link
                    href={link.href}
                    className="inline-block hover:opacity-70 transition-opacity"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Support & Policies */}
          <div className="col-span-1 lg:col-span-3">
            <h2 className="text-[11px] font-semibold tracking-[0.22em] uppercase text-[var(--iterate-on-dark-muted)] mb-3.5 sm:mb-5">
              <span className="sm:hidden">Policies</span>
              <span className="hidden sm:inline">Customer Care &amp; Policies</span>
            </h2>
            <ul className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-2 sm:gap-2.5 text-xs text-[var(--iterate-sand)]">
              {SITE_CONFIG.footer.legalLinks.map((link) => (
                <li key={link.href}>
                  <Link
                    href={link.href}
                    className="inline-block hover:opacity-70 transition-opacity"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Atelier Concierge */}
          <div className="col-span-2 md:col-span-1 lg:col-span-3 space-y-4 sm:space-y-5">
            <h2 className="text-[11px] font-semibold tracking-[0.22em] uppercase text-[var(--iterate-on-dark-muted)]">
              Atelier Concierge
            </h2>
            <ul className="space-y-2.5 sm:space-y-3 text-xs text-[var(--iterate-sand)]">
              <li className="flex items-start gap-2.5">
                <Phone className="w-3.5 h-3.5 mt-0.5 text-[var(--iterate-on-dark-muted)] shrink-0" />
                <a
                  href={SITE_CONFIG.contact.phoneHref}
                  className="hover:opacity-70 transition-opacity"
                >
                  {SITE_CONFIG.contact.phone}
                </a>
              </li>
              {SITE_CONFIG.contact.supportEmail && (
                <li className="flex items-start gap-2.5">
                  <Mail className="w-3.5 h-3.5 mt-0.5 text-[var(--iterate-on-dark-muted)] shrink-0" />
                  <span>{SITE_CONFIG.contact.supportEmail}</span>
                </li>
              )}
              <li className="flex items-start gap-2.5">
                <MessageCircle className="w-3.5 h-3.5 mt-0.5 text-[var(--iterate-on-dark-muted)] shrink-0" />
                <a
                  href={SITE_CONFIG.contact.whatsappHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:opacity-70 transition-opacity"
                >
                  WhatsApp: {SITE_CONFIG.contact.whatsappNumber}
                </a>
              </li>
              <li className="flex items-start gap-2.5">
                <InstagramIcon className="w-3.5 h-3.5 mt-0.5 text-[var(--iterate-on-dark-muted)] shrink-0" />
                <a
                  href={SITE_CONFIG.contact.instagramHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:opacity-70 transition-opacity"
                >
                  Instagram: {SITE_CONFIG.contact.instagramHandle}
                </a>
              </li>
            </ul>
            <div className="flex justify-center sm:justify-start pt-1 sm:pt-0">
              <Link
                href="/contact"
                className="inline-flex items-center gap-1.5 text-[11px] font-semibold tracking-[0.18em] uppercase text-[var(--iterate-sand)] border-b border-[rgb(232_210_181/0.4)] pb-1 hover:border-[var(--iterate-sand)] transition-colors"
              >
                <span>Contact &amp; Support Page</span>
                <ArrowUpRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          </div>
        </div>

        {/* Bottom Copyright Bar */}
        <div className="mt-8 pt-5 sm:mt-14 sm:pt-6 border-t border-[rgb(232_210_181/0.16)] flex flex-col sm:flex-row items-center justify-between gap-2.5 sm:gap-4 text-center sm:text-left text-[11px] text-[var(--iterate-on-dark-muted)]">
          <p>© 2026 THE ITERATE Menswear India. All rights reserved.</p>
          <p className="uppercase tracking-[0.18em]">
            Tamil Nadu Delivery · Guest Checkout
          </p>
        </div>
      </div>
    </footer>
  );
}
