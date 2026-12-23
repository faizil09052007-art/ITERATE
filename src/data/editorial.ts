import type { ProductSize } from "@/types/product";

export const EDITORIAL_CATEGORIES = [
  {
    id: "shirts",
    title: "Shirts",
    eyebrow: "The Shirt Collection",
    description:
      "Designed to move beyond occasions. Discover refined silhouettes that bring effortless character to the way you dress.",
    image: "/images/cat-shirts.jpg",
    href: "/shop?category=shirts",
  },
  {
    id: "pants",
    title: "Pants",
    eyebrow: "The Pants Collection",
    description:
      "A balance of structure and freedom. Thoughtfully shaped trousers that bring quiet confidence to every step.",
    image: "/images/cat-pants.jpg",
    href: "/shop?category=pants",
  },
  {
    id: "t-shirts",
    title: "T-Shirts",
    eyebrow: "The T-Shirt Collection",
    description:
      "The foundation of personal style. Explore effortless essentials that make simplicity feel distinctive.",
    image: "/images/cat-tshirts.jpg",
    href: "/shop?category=t-shirts",
  },
] as const;

export const BRAND_STORY = {
  eyebrow: "THE ITERATE Ethos",
  heading: "Built Through Deliberate Iteration, Never Seasonal Noise.",
  lead: "THE ITERATE was founded in India around a singular wardrobe discipline: fewer garments, endlessly refined.",
  paragraphs: [
    "Instead of chasing fleeting micro-trends, our studio refines every millimeter — from collar roll and pleat depth to fabric drape suited for warm afternoons and cool evenings.",
    "Our signature palette — Sand Beige, Deep Burgundy, and Warm Charcoal — is designed so every shirt, trouser, and tee pairs effortlessly across your daily rotation.",
  ],
  pillars: [
    {
      label: "Natural Fibers",
      value: "European Flax, Giza & Supima Cotton",
    },
    {
      label: "Indian Tailoring",
      value: "Pattern-graded for South Asian proportions",
    },
    {
      label: "Small-Batch Runs",
      value: "Numbered capsule quantities, zero overproduction",
    },
  ],
  primaryImage: "/images/atelier-measure.jpg",
  secondaryImage: "/images/atelier-fabric.jpg",
};

export const PROMO_CAPSULE = {
  eyebrow: "Debut Capsule — Autumn / Winter Edit",
  heading: "Monochrome Form, Warm Earth Tones.",
  description:
    "Discover the Burgundy Twill Overshirt layered over our Signature Supima Tee and Lodhi Double-Pleated Trouser — designed as a cohesive three-piece uniform.",
  ctaLabel: "Explore the Edit",
  ctaHref: "/shop?sort=featured",
  secondaryCtaLabel: "Shop Overshirts",
  secondaryCtaHref: "/shop?category=shirts",
  image: "/images/promo-banner.jpg",
};

export const SOCIAL_GALLERY = [
  {
    id: "soc-1",
    image: "/images/social-editorial-1.jpg",
    caption: "Deep Burgundy Malabar Overshirt over Warm Beige Jersey",
    href: "/product/malabar-heavy-brushed-overshirt",
  },
  {
    id: "soc-2",
    image: "/images/cat-shirts.jpg",
    caption: "Warm Ivory Alibaug Linen — Morning Atelier Light",
    href: "/product/the-alibaug-pure-linen-shirt",
  },
  {
    id: "soc-3",
    image: "/images/cat-pants.jpg",
    caption: "Lodhi Double-Pleated Trouser in Muted Sage",
    href: "/product/lodhi-double-pleated-trouser",
  },
  {
    id: "soc-4",
    image: "/images/hero-editorial.jpg",
    caption: "Measured Warm Beige Shirting — Daily Rotation",
    href: "/product/colaba-camp-collar-resort-shirt",
  },
];

export interface SizeGuideRow {
  size: ProductSize;
  chestIn: string;
  shoulderIn: string;
  waistIn: string;
  lengthTopIn: string;
  inseamIn: string;
}

export const SIZE_GUIDE_DATA: SizeGuideRow[] = [
  {
    size: "S",
    chestIn: "38–39\"",
    shoulderIn: "17.25\"",
    waistIn: "30\"",
    lengthTopIn: "27.5\"",
    inseamIn: "30.5\"",
  },
  {
    size: "M",
    chestIn: "40–41\"",
    shoulderIn: "18.0\"",
    waistIn: "32\"",
    lengthTopIn: "28.5\"",
    inseamIn: "31.0\"",
  },
  {
    size: "L",
    chestIn: "42–43\"",
    shoulderIn: "18.75\"",
    waistIn: "34\"",
    lengthTopIn: "29.5\"",
    inseamIn: "31.5\"",
  },
  {
    size: "XL",
    chestIn: "44–45\"",
    shoulderIn: "19.5\"",
    waistIn: "36\"",
    lengthTopIn: "30.25\"",
    inseamIn: "32.0\"",
  },
  {
    size: "XXL",
    chestIn: "46–48\"",
    shoulderIn: "20.25\"",
    waistIn: "38\"",
    lengthTopIn: "31.0\"",
    inseamIn: "32.0\"",
  },
];
