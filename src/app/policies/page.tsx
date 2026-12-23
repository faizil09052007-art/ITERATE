import React from "react";
import Link from "next/link";
import type { Metadata } from "next";
import { POLICY_LIST } from "@/data/policies";

export const metadata: Metadata = {
  title: "Legal & Store Policies",
  description:
    "THE ITERATE storefront policy templates including Privacy, Terms, Shipping, Cancellation, Returns, Exchange, and Refund policies.",
};

export default function PoliciesIndexPage() {
  return (
    <div className="it-container pt-8 sm:pt-12 pb-16 sm:pb-24">
      <div className="max-w-2xl border-b border-[var(--iterate-border)] pb-8 mb-10">
        <p className="it-eyebrow">Governance &amp; Care</p>
        <h1 className="it-heading text-4xl sm:text-5xl lg:text-6xl mt-2">
          Legal &amp; Policy Directory
        </h1>
        <p className="text-sm text-[var(--iterate-ink-muted)] mt-3 leading-relaxed">
          Store policies are published for storefront reference and remain
          subject to final commercial review.
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
        {POLICY_LIST.map((policy) => (
          <Link
            key={policy.slug}
            href={`/policies/${policy.slug}`}
            className="border border-[var(--iterate-border)] bg-[var(--iterate-surface)] hover:border-[var(--iterate-charcoal)] p-6 sm:p-7 transition-colors flex flex-col justify-between gap-4 group"
          >
            <div>
              <span className="it-eyebrow text-[10px] font-mono">
                {policy.lastUpdatedLabel}
              </span>
              <h2 className="it-heading text-2xl sm:text-3xl mt-1.5">
                {policy.title}
              </h2>
              <p className="text-xs sm:text-sm text-[var(--iterate-ink-muted)] mt-2 leading-relaxed">
                {policy.subtitle}
              </p>
            </div>
            <span className="it-link self-start">Read Policy →</span>
          </Link>
        ))}
      </div>
    </div>
  );
}
