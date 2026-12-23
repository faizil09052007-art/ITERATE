"use client";

import React from "react";
import { Clock, MapPin, MessageCircle, Phone } from "lucide-react";
import { InstagramIcon } from "@/components/brand/SocialIcons";
import { SITE_CONFIG } from "@/config/site";
import { buildWhatsAppContactUrl } from "@/lib/whatsapp";

export default function ContactPage() {
  const whatsappChatUrl = buildWhatsAppContactUrl(
    "Hello THE ITERATE, I would like assistance with sizing or an order."
  );

  return (
    <div className="it-container pt-6 sm:pt-12 pb-14 sm:pb-24">
      <div className="max-w-2xl border-b border-[var(--iterate-border)] pb-6 sm:pb-8 mb-7 sm:mb-10">
        <p className="it-eyebrow">Customer Care</p>
        <h1 className="it-heading text-3xl sm:text-5xl lg:text-6xl mt-1.5 sm:mt-2">
          Contact THE ITERATE
        </h1>
        <p className="text-sm text-[var(--iterate-ink-muted)] mt-3 leading-relaxed">
          Reach us directly via phone, WhatsApp chat, or Instagram for sizing
          guidance and order support.
        </p>
      </div>

      {/* 3 Primary Contact Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* 1. Contact Number */}
        <section className="border border-[var(--iterate-border)] bg-[var(--iterate-surface)] p-6 sm:p-8 flex flex-col justify-between gap-6">
          <div className="space-y-3">
            <Phone className="w-5 h-5 text-[var(--iterate-burgundy)]" />
            <h2 className="it-heading text-2xl sm:text-3xl">
              Contact Number
            </h2>
            <a
              href={SITE_CONFIG.contact.phoneHref}
              className="inline-block font-mono text-sm font-medium text-[var(--iterate-ink)] hover:text-[var(--iterate-burgundy)] transition-colors"
            >
              {SITE_CONFIG.contact.phone}
            </a>
            <p className="text-xs sm:text-sm text-[var(--iterate-ink-muted)] leading-relaxed">
              Speak directly with our menswear styling and customer support team.
            </p>
          </div>
          <div className="pt-4 border-t border-[var(--iterate-border)] flex items-center gap-2 text-xs text-[var(--iterate-ink-subtle)]">
            <Clock className="w-3.5 h-3.5 shrink-0" />
            <span>{SITE_CONFIG.contact.supportHours}</span>
          </div>
        </section>

        {/* 2. WhatsApp Direct Chat */}
        <section
          id="whatsapp"
          className="border border-[var(--iterate-border)] bg-[var(--iterate-surface-alt)] p-6 sm:p-8 flex flex-col justify-between gap-6"
        >
          <div className="space-y-3">
            <MessageCircle className="w-5 h-5 text-[var(--iterate-burgundy)]" />
            <h2 className="it-heading text-2xl sm:text-3xl">
              WhatsApp Direct Chat
            </h2>
            <p className="font-mono text-sm font-medium text-[var(--iterate-ink)]">
              {SITE_CONFIG.contact.whatsappNumber}
            </p>
            <p className="text-xs sm:text-sm text-[var(--iterate-ink-muted)] leading-relaxed">
              Quick fit advice, fabric questions, and garment availability.
            </p>
          </div>
          <a
            href={whatsappChatUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="btn btn-primary w-full"
          >
            Start WhatsApp Chat
          </a>
        </section>

        {/* 3. Instagram Account */}
        <section
          id="instagram"
          className="border border-[var(--iterate-border)] bg-[var(--iterate-surface)] p-6 sm:p-8 flex flex-col justify-between gap-6"
        >
          <div className="space-y-3">
            <InstagramIcon className="w-5 h-5 text-[var(--iterate-burgundy)]" />
            <h2 className="it-heading text-2xl sm:text-3xl">
              Instagram Account
            </h2>
            <a
              href={SITE_CONFIG.contact.instagramHref}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-block font-mono text-sm font-medium text-[var(--iterate-ink)] hover:text-[var(--iterate-burgundy)] transition-colors"
            >
              {SITE_CONFIG.contact.instagramHandle}
            </a>
            <p className="text-xs sm:text-sm text-[var(--iterate-ink-muted)] leading-relaxed">
              Follow upcoming capsule drops and lookbook dispatches.
            </p>
          </div>
          <a
            href={SITE_CONFIG.contact.instagramHref}
            target="_blank"
            rel="noopener noreferrer"
            className="btn btn-outline w-full text-center !px-4 sm:!px-7 !tracking-[0.14em] sm:!tracking-[0.2em]"
          >
            Visit {SITE_CONFIG.contact.instagramHandle} on Instagram
          </a>
        </section>
      </div>

      {/* Optional Atelier Location / Support Email Note (shown only if configured) */}
      {(SITE_CONFIG.contact.atelierAddress || SITE_CONFIG.contact.supportEmail) && (
        <div className="mt-8 border border-[var(--iterate-border)] bg-[var(--iterate-surface)] p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-xs text-[var(--iterate-ink-muted)]">
          {SITE_CONFIG.contact.atelierAddress && (
            <div className="flex items-center gap-2.5">
              <MapPin className="w-4 h-4 text-[var(--iterate-burgundy)] shrink-0" />
              <span>{SITE_CONFIG.contact.atelierAddress}</span>
            </div>
          )}
          {SITE_CONFIG.contact.supportEmail && (
            <span>Support Email: {SITE_CONFIG.contact.supportEmail}</span>
          )}
        </div>
      )}
    </div>
  );
}
