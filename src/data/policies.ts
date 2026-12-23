import type { PolicyDocument } from "@/types/product";

export const POLICY_DOCUMENTS: Record<string, PolicyDocument> = {
  privacy: {
    slug: "privacy",
    title: "Privacy Policy",
    subtitle:
      "Policy terms prepared for THE ITERATE India storefront use.",
    lastUpdatedLabel: "Draft — Pending Legal Review",
    isPlaceholder: true,
    sections: [
      {
        heading: "1. Scope & Local Storage Notice",
        paragraphs: [
          "When analytics or marketing tools are enabled for a future release, their use should be disclosed here before activation.",
          "Browser local storage retains guest shopping-bag and wishlist selections for convenience. No customer personal information, profiles, addresses, or order histories are stored in local storage or the storefront database.",
        ],
      },
      {
        heading: "2. WhatsApp Order Handoff",
        paragraphs: [
          "Delivery details entered during guest checkout are formatted into an order summary image and WhatsApp handoff that you share directly with THE ITERATE (+91 7339550013) to confirm your order.",
        ],
      },
      {
        heading: "3. Data Contact & Grievances",
        paragraphs: [
          "For privacy questions, use the customer care contact details published on this storefront.",
        ],
      },
    ],
  },
  terms: {
    slug: "terms",
    title: "Terms & Conditions",
    subtitle:
      "Storefront usage terms for THE ITERATE menswear.",
    lastUpdatedLabel: "Draft — Pending Legal Review",
    isPlaceholder: true,
    sections: [
      {
        heading: "1. Storefront Terms",
        paragraphs: [
          "Displayed garment prices, stock counts, and delivery estimates are subject to confirmation before an order is accepted.",
        ],
      },
      {
        heading: "2. Intellectual Property",
        paragraphs: [
          "THE ITERATE wordmark, ribbon emblem, editorial photography, and garment design descriptions are proprietary brand assets. Unauthorized commercial reproduction is prohibited.",
        ],
      },
      {
        heading: "3. Governing Law",
        paragraphs: [
          "Transactions in India are governed by applicable commercial and consumer protection laws.",
        ],
      },
    ],
  },
  shipping: {
    slug: "shipping",
    title: "Shipping Policy",
    subtitle:
      "Domestic Indian dispatch and delivery schedule.",
    lastUpdatedLabel: "Draft — Pending Logistics Review",
    isPlaceholder: true,
    sections: [
      {
        heading: "1. Serviceable PIN Codes",
        paragraphs: [
          "PIN code validation identifies a valid Indian delivery format. Final serviceability is confirmed by the current fulfilment process.",
        ],
      },
      {
        heading: "2. Tamil Nadu Shipping & Offers",
        paragraphs: [
          "Delivery is currently available within Tamil Nadu only. Orders of ₹1,999 or above receive FREE shipping. For orders below ₹1,999, shipping is ₹69 for Chennai and Kanniyakumari, ₹59 for Thiruvarur, and ₹49 for all other Tamil Nadu districts. Orders of ₹2,499 or above also receive an automatic 5% discount.",
        ],
      },
    ],
  },
  cancellation: {
    slug: "cancellation",
    title: "Cancellation Policy",
    subtitle:
      "Order cancellation window framework prior to dispatch.",
    lastUpdatedLabel: "Draft — Pending Legal Review",
    isPlaceholder: true,
    sections: [
      {
        heading: "1. Pre-Dispatch Cancellations",
        paragraphs: [
          "Eligible customers can request cancellation before the order leaves the warehouse by contacting THE ITERATE directly via WhatsApp or phone.",
        ],
      },
      {
        heading: "2. Post-Dispatch Handling",
        paragraphs: [
          "Orders handed over to a courier follow the standard Return Policy after delivery.",
        ],
      },
    ],
  },
  returns: {
    slug: "returns",
    title: "Return Policy",
    subtitle:
      "Garment inspection and return eligibility guidelines.",
    lastUpdatedLabel: "Draft — Pending Legal Review",
    isPlaceholder: true,
    sections: [
      {
        heading: "1. Return Window & Garment Condition",
        paragraphs: [
          "Returns are intended for unworn, unwashed garments with original woven tags and atelier packaging intact.",
        ],
      },
      {
        heading: "2. Reverse Pickup & Quality Check",
        paragraphs: [
          "Reverse pickup scheduling and return status remain subject to fulfilment availability.",
        ],
      },
    ],
  },
  exchange: {
    slug: "exchange",
    title: "Exchange Policy",
    subtitle:
      "Size and colour exchange framework for THE ITERATE garments.",
    lastUpdatedLabel: "Draft — Pending Legal Review",
    isPlaceholder: true,
    sections: [
      {
        heading: "1. Size & Variant Exchanges",
        paragraphs: [
          "Size or colour exchanges are subject to availability and the current return process.",
        ],
      },
      {
        heading: "2. Sizing Concierge",
        paragraphs: [
          "Before ordering, refer to the detailed garment measurements inside the Size Guide on each product page.",
        ],
      },
    ],
  },
  refund: {
    slug: "refund",
    title: "Refund Policy",
    subtitle:
      "Refund timeline and payment method settlement framework.",
    lastUpdatedLabel: "Draft — Pending Payment Review",
    isPlaceholder: true,
    sections: [
      {
        heading: "1. Settlement Method & Timelines",
        paragraphs: [
          "Approved refunds are processed according to the original payment method and applicable settlement timelines.",
        ],
      },
    ],
  },
};

export const POLICY_LIST = Object.values(POLICY_DOCUMENTS);
