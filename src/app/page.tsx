import React, { Suspense } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { RevealBlock } from "@/components/ui/MotionPrimitives";
import { RightHeroCarousel } from "@/components/home/RightHeroCarousel";
import { ProductCard } from "@/components/product/ProductCard";
import { EDITORIAL_CATEGORIES } from "@/data/editorial";
import { fetchProductsFromDb } from "@/lib/server/catalog-db";

async function FeaturedProductsLoader() {
  const { data } = await fetchProductsFromDb({ sort: "featured" });
  const featured = data.filter((product) => product.featured).slice(0, 8);
  const products = featured.length > 0 ? featured : data.slice(0, 8);

  if (products.length === 0) return null;

  return (
    <section
      aria-labelledby="featured-products-heading"
      className="border-t border-[var(--iterate-border)] bg-[var(--iterate-surface)] py-12 sm:py-24"
    >
      <div className="it-container">
        <RevealBlock className="mb-7 sm:mb-12 flex flex-col gap-3 sm:gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="it-eyebrow">FRESH FROM ITERATE</p>
            <h2
              id="featured-products-heading"
              className="mt-2 it-heading text-3xl sm:text-4xl lg:text-5xl"
            >
              New Arrivals
            </h2>
          </div>
          <Link href="/shop" className="it-link self-start sm:self-auto">
            <span>Shop All</span>
            <ArrowRight />
          </Link>
        </RevealBlock>
        <div className="grid grid-cols-2 gap-4 sm:gap-6 lg:grid-cols-4">
          {products.map((product, index) => (
            <ProductCard
              key={product.id}
              product={product}
              priority={index < 4}
            />
          ))}
        </div>
      </div>
    </section>
  );
}

export default function HomePage() {
  return (
    <div>
      {/* HERO SECTION */}
      <section
        aria-label="THE ITERATE Menswear Hero"
        className="relative bg-[var(--iterate-bg)] border-b border-[var(--iterate-border)]"
      >
        <div className="it-container py-6 sm:py-16 lg:py-20">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 sm:gap-10 lg:gap-14 items-center">
            <div className="lg:col-span-5 space-y-4 sm:space-y-6 order-2 lg:order-1 animate-fade-up">
              <p className="it-eyebrow">THE ART OF DRESSING</p>

              <h1 className="it-heading text-[2.5rem] sm:text-6xl lg:text-[4.25rem] leading-[0.96]">
                Tailored{" "}
                <span className="block text-[var(--iterate-burgundy)]">
                  To Iterate.
                </span>
              </h1>

              <p className="font-editorial text-xl sm:text-[26px] text-[var(--iterate-ink)] leading-[1.35]">
                <span className="block">Confidence begins with how</span>
                <span className="block">you present yourself</span>
              </p>

              <p className="text-xs sm:text-sm text-[var(--iterate-ink-muted)] leading-relaxed max-w-md">
                THE ITERATE is built on a simple idea: continuously refining
                everyday clothing so each shirt, trouser, and tee fits
                naturally, feels effortless, and elevates your personal style.
              </p>

              <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-2.5 sm:gap-3 pt-1 sm:pt-2">
                <Link
                  href="/shop"
                  className="btn btn-primary btn-lg !px-3 sm:!px-7 !text-[11px] sm:!text-[12px] whitespace-nowrap"
                >
                  <span>Shop Now</span>
                  <ArrowRight />
                </Link>
                <a
                  href="#categories"
                  className="btn btn-outline btn-lg !px-3 sm:!px-7 !text-[11px] sm:!text-[12px] whitespace-nowrap"
                >
                  <span>Explore Collection</span>
                </a>
              </div>

              <div className="pt-3 sm:pt-4 border-t border-[var(--iterate-border)] flex flex-wrap items-center justify-center sm:justify-start gap-x-3 sm:gap-x-6 gap-y-1.5 text-[10px] sm:text-[11px] uppercase tracking-[0.14em] sm:tracking-[0.18em] text-[var(--iterate-ink-muted)] text-center sm:text-left">
                <span>15% Off All Pieces</span>
                <span className="text-[var(--iterate-border-strong)]">|</span>
                <span>Free Shipping ≥ ₹1,999</span>
                <span className="hidden sm:inline text-[var(--iterate-border-strong)]">|</span>
                <span>Extra 5% Off ≥ ₹2,499</span>
              </div>
            </div>

            <div className="lg:col-span-7 order-1 lg:order-2">
              <RightHeroCarousel />
            </div>
          </div>
        </div>
      </section>

      {/* FEATURED CATEGORIES */}
      <section
        id="categories"
        aria-labelledby="categories-heading"
        className="py-12 sm:py-24 bg-[var(--iterate-bg)]"
      >
        <div className="it-container">
          <RevealBlock className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 sm:gap-4 mb-7 sm:mb-12">
            <div>
              <p className="it-eyebrow">Categories</p>
              <h2
                id="categories-heading"
                className="it-heading text-3xl sm:text-4xl lg:text-5xl mt-2"
              >
                Explore the Collection
              </h2>
            </div>
            <Link href="/shop" className="it-link self-start sm:self-auto">
              <span>View All</span>
              <ArrowRight />
            </Link>
          </RevealBlock>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 lg:gap-8">
            {EDITORIAL_CATEGORIES.map((category, idx) => (
              <RevealBlock key={category.id} delay={idx * 0.06} className="h-full">
                <Link
                  href={category.href}
                  className="group flex flex-col h-full border border-[var(--iterate-border)] bg-[var(--iterate-surface)] hover:border-[var(--iterate-charcoal)] transition-colors duration-300"
                >
                  <div className="relative aspect-[3/4] overflow-hidden bg-[var(--iterate-surface-alt)]">
                    <Image
                      src={category.image}
                      alt={`THE ITERATE ${category.title}`}
                      fill
                      sizes="(max-width: 768px) 100vw, 50vw"
                      quality={95}
                      className="object-cover object-top transition-transform duration-700 ease-out group-hover:scale-[1.04]"
                    />
                  </div>
                  <div className="p-5 sm:p-6 border-t border-[var(--iterate-border)] flex-1 flex flex-col">
                    <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-[var(--iterate-ink-subtle)] mb-1.5">
                      {category.eyebrow}
                    </p>
                    <div className="flex items-center justify-between gap-3">
                      <h3 className="it-heading text-2xl sm:text-3xl text-[var(--iterate-ink)] group-hover:text-[var(--iterate-burgundy)] transition-colors">
                        {category.title}
                      </h3>
                      <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold tracking-[0.16em] uppercase text-[var(--iterate-ink)] group-hover:text-[var(--iterate-burgundy)] transition-colors">
                        <span>Explore</span>
                        <ArrowRight className="w-3.5 h-3.5 transition-transform duration-300 group-hover:translate-x-1" />
                      </span>
                    </div>
                    <p className="text-xs text-[var(--iterate-ink-muted)] mt-2.5 leading-relaxed">
                      {category.description}
                    </p>
                  </div>
                </Link>
              </RevealBlock>
            ))}
          </div>
        </div>
      </section>

      <Suspense
        fallback={
          <section className="border-t border-[var(--iterate-border)] bg-[var(--iterate-surface)] py-16 sm:py-24">
            <div className="it-container">
              <div className="mb-10 h-12 w-64 it-skeleton" />
              <div className="grid grid-cols-2 gap-4 sm:gap-6 lg:grid-cols-4">
                {Array.from({ length: 8 }, (_, index) => (
                  <div key={index} className="aspect-[3/4] it-skeleton" />
                ))}
              </div>
            </div>
          </section>
        }
      >
        <FeaturedProductsLoader />
      </Suspense>

      {/* EDITORIAL STATEMENT BAND — Deep Burgundy accent band with Sand Beige ink */}
      <section className="bg-[var(--iterate-burgundy)] text-[var(--iterate-sand)] border-t border-[var(--iterate-burgundy)] py-12 sm:py-20">
        <div className="mx-auto max-w-4xl px-4 sm:px-6 text-center">
          <p className="text-[10px] font-semibold uppercase tracking-[0.26em] text-[rgb(232_210_181/0.72)] mb-3 sm:mb-4">
            The Wardrobe Maxim
          </p>
          <p
            lang="ta"
            className="font-tamil-display text-2xl sm:text-[36px] font-medium text-[var(--iterate-sand)] leading-[1.55]"
          >
            &quot;ஆள் பாதி ஆடை பாதி.&quot;
          </p>
        </div>
      </section>

      {/* PURE TAMIL THIRUKKURAL SECTION */}
      <section
        aria-label="திருக்குறள்"
        className="bg-[var(--iterate-bg)] border-t border-[var(--iterate-border)] py-10 sm:py-24"
      >
        <div className="mx-auto max-w-3xl px-4 sm:px-6">
          <div
            lang="ta"
            className="bg-[var(--iterate-surface)] border border-[var(--iterate-border-strong)] px-3.5 py-5 sm:px-12 sm:py-10 text-left"
          >
            <blockquote className="font-tamil text-[10.5px] min-[410px]:text-[11.5px] sm:text-[17px] md:text-[18px] font-medium leading-[1.85] sm:leading-[1.95] text-[var(--iterate-ink)] text-left">
              <span className="block sm:whitespace-nowrap">
                உருவுகண்டு எள்ளாமை வேண்டும் உருள்பெருந்தேர்க்கு
              </span>
              <span className="block sm:whitespace-nowrap">
                அச்சாணி அன்னார் உடைத்து.
              </span>
            </blockquote>

            <p className="mt-2.5 sm:mt-3 text-right font-tamil italic text-xs sm:text-sm text-[var(--iterate-burgundy)]">
              – திருவள்ளுவர்
            </p>

            <div className="it-rule my-4 sm:my-6" />

            <p className="font-tamil text-xs sm:text-base font-semibold text-[var(--iterate-burgundy)] text-left">
              பொருள்:
            </p>

            <p className="mt-2 sm:mt-2.5 font-tamil text-[12.5px] sm:text-[15px] leading-[1.75] sm:leading-[1.9] text-[var(--iterate-ink-muted)] text-left">
              ஒருவரின் வெளித் தோற்றத்தைக் கண்டு அவரைத் தாழ்வாக எண்ணக் கூடாது.
              பெரிய தேரைத் தாங்கி நடத்தும் சிறிய அச்சாணியைப் போல, தோற்றத்தில்
              சிறியவராக இருந்தாலும் பெரிய பொறுப்புகளைத் தாங்கும் திறன்
              கொண்டவர்கள் உலகில் உள்ளனர்.
            </p>
          </div>

          <div className="mt-6 sm:mt-10 text-center">
            <Link href="/shop" className="it-link">
              <span>Discover All Garments</span>
              <ArrowRight />
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
