import React, { Suspense } from "react";
import Link from "next/link";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { AlertCircle } from "lucide-react";
import { POLICY_DOCUMENTS, POLICY_LIST } from "@/data/policies";

interface PolicyPageProps {
  params: Promise<{ slug: string }>;
}

export async function generateStaticParams() {
  return POLICY_LIST.map((policy) => ({ slug: policy.slug }));
}

export async function generateMetadata({
  params,
}: PolicyPageProps): Promise<Metadata> {
  const { slug } = await params;
  const doc = POLICY_DOCUMENTS[slug];
  if (!doc) return { title: "Policy Not Found" };
  return {
    title: doc.title,
    description: doc.subtitle,
  };
}

async function PolicyDetailContent({ params }: PolicyPageProps) {
  const { slug } = await params;
  const doc = POLICY_DOCUMENTS[slug];
  if (!doc) {
    notFound();
  }

  return (
    <div className="it-container pt-6 sm:pt-12 pb-14 sm:pb-24">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 sm:gap-8 lg:gap-12">
        {/* Sidebar Policy Navigation */}
        <aside className="lg:col-span-3">
          <div className="border border-[var(--iterate-border)] bg-[var(--iterate-surface-alt)] p-3.5 sm:p-5 lg:sticky lg:top-28">
            <h2 className="it-eyebrow mb-3 sm:mb-4">Store Policies</h2>
            <nav aria-label="Legal and policy navigation">
              <ul className="flex lg:flex-col gap-1.5 overflow-x-auto no-scrollbar text-xs">
                {POLICY_LIST.map((item) => {
                  const active = item.slug === doc.slug;
                  return (
                    <li key={item.slug} className="shrink-0 lg:shrink">
                      <Link
                        href={`/policies/${item.slug}`}
                        className={`block py-2 px-3 border transition-colors whitespace-nowrap lg:whitespace-normal ${
                          active
                            ? "bg-[var(--iterate-charcoal)] text-[var(--iterate-sand)] border-[var(--iterate-charcoal)] font-medium"
                            : "bg-[var(--iterate-surface)] border-[var(--iterate-border)] text-[var(--iterate-ink-muted)] hover:text-[var(--iterate-ink)] hover:border-[var(--iterate-border-strong)]"
                        }`}
                      >
                        {item.title}
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </nav>
          </div>
        </aside>

        {/* Policy Body */}
        <article className="lg:col-span-9 bg-[var(--iterate-surface)] border border-[var(--iterate-border)] p-6 sm:p-10 space-y-6">
          <div className="border-b border-[var(--iterate-border)] pb-6">
            <p className="it-eyebrow font-mono">{doc.lastUpdatedLabel}</p>
            <h1 className="it-heading text-4xl sm:text-5xl mt-2">
              {doc.title}
            </h1>
            <p className="text-sm text-[var(--iterate-ink-muted)] mt-2.5 leading-relaxed">
              {doc.subtitle}
            </p>
          </div>

          {doc.isPlaceholder && (
            <div className="it-notice bg-[var(--iterate-surface-alt)] border-[var(--iterate-border-strong)] p-4 gap-3">
              <AlertCircle className="w-4 h-4 text-[var(--iterate-burgundy)] shrink-0 mt-0.5" />
              <p>
                <strong>Draft policy notice:</strong> This policy is available
                for storefront guidance and should be finalized before any
                commercial launch.
              </p>
            </div>
          )}

          <div className="space-y-8">
            {doc.sections.map((section) => (
              <section key={section.heading} className="space-y-2.5">
                <h2 className="it-heading text-2xl sm:text-3xl">
                  {section.heading}
                </h2>
                {section.paragraphs.map((p, idx) => (
                  <p
                    key={idx}
                    className="text-sm text-[var(--iterate-ink-muted)] leading-relaxed"
                  >
                    {p}
                  </p>
                ))}
              </section>
            ))}
          </div>
        </article>
      </div>
    </div>
  );
}

export default function PolicyDetailPage({ params }: PolicyPageProps) {
  return (
    <Suspense
      fallback={
        <div className="it-container pt-6 sm:pt-12 pb-14 sm:pb-24">
          <div className="h-96 it-skeleton" />
        </div>
      }
    >
      <PolicyDetailContent params={params} />
    </Suspense>
  );
}
