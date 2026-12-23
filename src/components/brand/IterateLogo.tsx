import React from "react";
import Image from "next/image";

interface IterateLogoProps {
  variant?: "horizontal" | "lockup" | "wordmark" | "mark";
  size?: "sm" | "md" | "lg";
  tone?: "default" | "sand";
  className?: string;
  priority?: boolean;
}

const SIZE_WIDTHS: Record<
  NonNullable<IterateLogoProps["variant"]>,
  Record<NonNullable<IterateLogoProps["size"]>, number>
> = {
  horizontal: { sm: 92, md: 108, lg: 136 },
  lockup: { sm: 132, md: 168, lg: 210 },
  wordmark: { sm: 92, md: 108, lg: 136 },
  mark: { sm: 92, md: 108, lg: 136 },
};

/**
 * Renders the official THE ITERATE brand logo in the three-colour palette
 * (Deep Burgundy + Warm Charcoal on light surfaces; Sand Beige on dark surfaces).
 */
export function IterateLogo({
  variant = "horizontal",
  size = "md",
  tone = "default",
  className = "",
  priority = false,
}: IterateLogoProps) {
  const width = SIZE_WIDTHS[variant][size];
  const src =
    tone === "sand"
      ? "/brand/the-iterate-logo-sand.png"
      : "/brand/the-iterate-logo-tone.png";

  return (
    <Image
      src={src}
      alt="THE ITERATE"
      width={1511}
      height={780}
      priority={priority}
      style={{ width, height: "auto" }}
      className={`shrink-0 select-none ${className}`}
    />
  );
}
