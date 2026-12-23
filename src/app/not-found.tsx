import Link from "next/link";

export default function NotFound() {
  return (
    <div className="it-container py-20 sm:py-28 text-center">
      <div className="max-w-xl mx-auto border border-[var(--iterate-border)] bg-[var(--iterate-surface)] px-6 py-14 sm:px-10 sm:py-16">
        <p className="it-eyebrow">404 · Page Not Found</p>
        <h1 className="it-heading text-4xl sm:text-5xl mt-3">
          This Garment or Page Has Moved
        </h1>
        <p className="text-sm text-[var(--iterate-ink-muted)] mt-3 leading-relaxed">
          Explore our active collection of shirts, pleated trousers, and everyday
          tees, or return to THE ITERATE homepage.
        </p>
        <div className="mt-8 flex flex-col sm:flex-row justify-center gap-3">
          <Link href="/" className="btn btn-outline">
            Return Home
          </Link>
          <Link href="/shop" className="btn btn-primary">
            Shop Collection
          </Link>
        </div>
      </div>
    </div>
  );
}
