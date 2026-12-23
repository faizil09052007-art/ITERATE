import { SITE_CONFIG } from "@/config/site";
import {
  formatINR,
  getDisplayOriginalPrice,
  PRODUCT_DISCOUNT_LABEL,
} from "@/lib/format";
import type { GuestPricingBreakdown } from "@/lib/pricing";
import {
  formatDeliveryAddress,
  normalizeIndianPhone,
  type CheckoutCustomerDetails,
} from "@/lib/whatsapp";
import type { CartItem } from "@/types/product";

export interface GenerateOrderImageInput {
  orderRef: string;
  orderDate: string;
  locality?: string | null;
  customer: CheckoutCustomerDetails;
  items: CartItem[];
  pricing: GuestPricingBreakdown;
}

export interface GeneratedOrderImage {
  blob: Blob;
  file: File;
  objectUrl: string;
  dataUrl: string;
  filename: string;
}

const BRAND_COLORS = {
  bg: "#F6EDE1",
  surface: "#FBF7F1",
  surfaceAlt: "#EFE2CF",
  burgundy: "#590907",
  burgundyDeep: "#3F0705",
  beige: "#E8D2B5",
  sage: "#5F574F",
  sageDeep: "#5F574F",
  gold: "#E8D2B5",
  ink: "#252321",
  inkMuted: "#5F574F",
  inkSubtle: "#73695C",
  border: "#DCCFBE",
  borderStrong: "#B5A48D",
} as const;

const CANVAS_WIDTH = 1040;
const CANVAS_SCALE = 1.5;
const OUTER_PAD = 18;
const CARD_PAD_X = 22;
const CARD_WIDTH = CANVAS_WIDTH - OUTER_PAD * 2;
const INNER_WIDTH = CARD_WIDTH - CARD_PAD_X * 2;

const FONT_SANS =
  '"Plus Jakarta Sans", -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
const FONT_DISPLAY = `"Syne", ${FONT_SANS}`;
const FONT_MONO = '"IBM Plex Mono", ui-monospace, SFMono-Regular, monospace';

function loadImage(src: string, timeoutMs = 2500): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    if (typeof window === "undefined" || !src) {
      resolve(null);
      return;
    }
    const img = new window.Image();
    img.crossOrigin = "anonymous";
    let settled = false;

    const finish = (result: HTMLImageElement | null) => {
      if (settled) return;
      settled = true;
      window.clearTimeout(timer);
      resolve(result);
    };

    const timer = window.setTimeout(() => finish(null), timeoutMs);
    img.onload = () => finish(img.naturalWidth > 0 ? img : null);
    img.onerror = () => finish(null);
    img.src = src;
  });
}

/**
 * Warms the browser image cache for logo and product thumbnails when the
 * confirmation popup opens so PNG generation is instant on Confirm Order.
 */
export function preloadOrderImageAssets(imageSrcs: string[]): void {
  if (typeof window === "undefined") return;
  const sources = ["/brand/the-iterate-logo.png", ...imageSrcs];
  for (const src of Array.from(new Set(sources))) {
    if (!src) continue;
    const img = new window.Image();
    img.crossOrigin = "anonymous";
    img.src = src;
  }
}

function drawCoverImageTop(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  dx: number,
  dy: number,
  dw: number,
  dh: number
) {
  const sw = img.naturalWidth;
  const sh = img.naturalHeight;
  if (!sw || !sh) return;

  const targetRatio = dw / dh;
  const srcRatio = sw / sh;

  let sx = 0;
  let sy = 0;
  let cropW = sw;
  let cropH = sh;

  if (srcRatio > targetRatio) {
    cropW = sh * targetRatio;
    sx = (sw - cropW) / 2;
  } else {
    cropH = sw / targetRatio;
    sy = Math.max(0, (sh - cropH) * 0.12);
  }

  ctx.drawImage(img, sx, sy, cropW, cropH, dx, dy, dw, dh);
}

function wrapText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string[] {
  const trimmed = text.trim();
  if (!trimmed) return [""];

  const words = trimmed.split(/\s+/);
  const lines: string[] = [];
  let current = "";

  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;
    if (ctx.measureText(candidate).width <= maxWidth) {
      current = candidate;
      continue;
    }

    if (current) {
      lines.push(current);
      current = "";
    }

    if (ctx.measureText(word).width <= maxWidth) {
      current = word;
    } else {
      let chunk = "";
      for (const char of word) {
        if (ctx.measureText(chunk + char).width > maxWidth && chunk) {
          lines.push(chunk);
          chunk = char;
        } else {
          chunk += char;
        }
      }
      current = chunk;
    }
  }

  if (current) {
    lines.push(current);
  }

  return lines;
}

function drawStrikethroughText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  fontSize: number
) {
  ctx.fillText(text, x, y);
  const width = ctx.measureText(text).width;
  const lineY = y - fontSize * 0.3;
  ctx.save();
  ctx.strokeStyle = ctx.fillStyle;
  ctx.lineWidth = 1.1;
  ctx.beginPath();
  ctx.moveTo(x, lineY);
  ctx.lineTo(x + width, lineY);
  ctx.stroke();
  ctx.restore();
}

export async function generateOrderSummaryImage(
  input: GenerateOrderImageInput
): Promise<GeneratedOrderImage> {
  if (typeof document === "undefined") {
    throw new Error("Order image generation is only available in the browser.");
  }

  if (document.fonts?.ready) {
    await Promise.race([
      document.fonts.ready,
      new Promise((resolve) => window.setTimeout(resolve, 600)),
    ]);
  }

  const uniqueImageUrls = Array.from(
    new Set(input.items.map((item) => item.image).filter(Boolean))
  );

  const [logoImg, ...loadedItemImages] = await Promise.all([
    loadImage("/brand/the-iterate-logo.png"),
    ...uniqueImageUrls.map((src) => loadImage(src)),
  ]);

  const itemImageMap = new Map<string, HTMLImageElement | null>();
  uniqueImageUrls.forEach((src, index) => {
    itemImageMap.set(src, loadedItemImages[index] ?? null);
  });

  const measureCanvas = document.createElement("canvas");
  const mCtx = measureCanvas.getContext("2d");
  if (!mCtx) {
    throw new Error("Canvas 2D context is unavailable.");
  }

  const normalizedPhone =
    normalizeIndianPhone(input.customer.phone) ?? input.customer.phone.trim();
  const baseAddress = formatDeliveryAddress(input.customer);
  const fullAddress = input.locality
    ? `${input.locality}, ${baseAddress}`
    : baseAddress;
  const totalQty = input.items.reduce((sum, item) => sum + item.quantity, 0);

  // Two-column compact horizontal geometry
  const colGap = 24;
  const leftColW = 320;
  const rightColW = INNER_WIDTH - leftColW - colGap;

  mCtx.font = `600 15px ${FONT_SANS}`;
  const nameLines = wrapText(mCtx, input.customer.fullName.trim(), leftColW);

  mCtx.font = `400 13px ${FONT_SANS}`;
  const addressLines = wrapText(mCtx, fullAddress, leftColW);

  const thumbW = 42;
  const thumbH = 54;
  const priceColW = 104;
  const itemTextMaxW = rightColW - thumbW - 14 - priceColW;

  mCtx.font = `600 14px ${FONT_SANS}`;
  const measuredItems = input.items.map((item) => {
    const titleLines = wrapText(mCtx, item.name, itemTextMaxW);
    const rowHeight = Math.max(thumbH + 12, titleLines.length * 18 + 38);
    return { item, titleLines, rowHeight };
  });

  const topAccentH = 5;
  const headerH = 66;
  const bodyPadTop = 16;
  const bodyPadBottom = 16;

  const leftColH =
    22 +
    nameLines.length * 20 +
    24 +
    22 +
    addressLines.length * 18 +
    26;

  const itemsHeaderH = 24;
  const itemsListH = measuredItems.reduce((sum, m) => sum + m.rowHeight, 0);
  const totalsBarH = input.pricing.discount > 0 ? 74 : 58;
  const rightColH = itemsHeaderH + itemsListH + 10 + totalsBarH;

  const bodyH = bodyPadTop + Math.max(leftColH, rightColH) + bodyPadBottom;
  const cardH = topAccentH + headerH + bodyH;
  const totalHeight = OUTER_PAD * 2 + cardH;

  const canvas = document.createElement("canvas");
  canvas.width = Math.round(CANVAS_WIDTH * CANVAS_SCALE);
  canvas.height = Math.round(totalHeight * CANVAS_SCALE);

  const ctx = canvas.getContext("2d");
  if (!ctx) {
    throw new Error("Unable to initialize PNG renderer.");
  }

  ctx.scale(CANVAS_SCALE, CANVAS_SCALE);

  // Clean light canvas margin around neat bordered card
  ctx.fillStyle = BRAND_COLORS.bg;
  ctx.fillRect(0, 0, CANVAS_WIDTH, totalHeight);

  const cardX = OUTER_PAD;
  const cardY = OUTER_PAD;

  // Main bordered horizontal card
  ctx.fillStyle = BRAND_COLORS.surface;
  ctx.fillRect(cardX, cardY, CARD_WIDTH, cardH);

  // Top deep burgundy accent bar
  ctx.fillStyle = BRAND_COLORS.burgundy;
  ctx.fillRect(cardX, cardY, CARD_WIDTH, topAccentH);

  // Header band
  const headerY = cardY + topAccentH;
  ctx.fillStyle = BRAND_COLORS.surfaceAlt;
  ctx.fillRect(cardX, headerY, CARD_WIDTH, headerH);

  // Outer card border & header bottom divider
  ctx.strokeStyle = BRAND_COLORS.borderStrong;
  ctx.lineWidth = 1.25;
  ctx.strokeRect(cardX + 0.5, cardY + 0.5, CARD_WIDTH - 1, cardH - 1);

  ctx.beginPath();
  ctx.moveTo(cardX, headerY + headerH);
  ctx.lineTo(cardX + CARD_WIDTH, headerY + headerH);
  ctx.stroke();

  // Exact logo + Title on left of header
  const contentLeft = cardX + CARD_PAD_X;
  const contentRight = cardX + CARD_WIDTH - CARD_PAD_X;

  let titleStartX = contentLeft;
  if (logoImg) {
    const logoH = 34;
    const logoW = (logoImg.naturalWidth / logoImg.naturalHeight) * logoH;
    ctx.drawImage(logoImg, contentLeft, headerY + 16, logoW, logoH);
    titleStartX = contentLeft + logoW + 16;

    // Subtle vertical divider between logo and title
    ctx.strokeStyle = BRAND_COLORS.borderStrong;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(titleStartX - 8, headerY + 18);
    ctx.lineTo(titleStartX - 8, headerY + 48);
    ctx.stroke();
  }

  ctx.fillStyle = BRAND_COLORS.ink;
  ctx.font = `700 16px ${FONT_DISPLAY}`;
  ctx.fillText("THE ITERATE – ORDER SUMMARY", titleStartX, headerY + 32);

  ctx.fillStyle = BRAND_COLORS.sageDeep;
  ctx.font = `500 11px ${FONT_MONO}`;
  ctx.fillText(
    `WHATSAPP ORDER · ${SITE_CONFIG.contact.whatsappNumber}`,
    titleStartX,
    headerY + 50
  );

  // Order Ref & Date on right of header
  ctx.textAlign = "right";
  ctx.fillStyle = BRAND_COLORS.burgundy;
  ctx.font = `600 14px ${FONT_MONO}`;
  ctx.fillText(input.orderRef, contentRight, headerY + 31);

  ctx.fillStyle = BRAND_COLORS.inkMuted;
  ctx.font = `500 12px ${FONT_SANS}`;
  ctx.fillText(input.orderDate, contentRight, headerY + 50);
  ctx.textAlign = "left";

  // Two-Column Body
  const bodyTop = headerY + headerH + bodyPadTop;
  const leftX = contentLeft;
  const dividerX = leftX + leftColW + colGap / 2;
  const rightColX = leftX + leftColW + colGap;

  // Vertical column separator
  ctx.strokeStyle = BRAND_COLORS.border;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(dividerX, bodyTop);
  ctx.lineTo(dividerX, cardY + cardH - bodyPadBottom);
  ctx.stroke();

  // LEFT COLUMN: Customer & Delivery Details
  let ly = bodyTop + 10;
  ctx.fillStyle = BRAND_COLORS.sageDeep;
  ctx.font = `600 11px ${FONT_MONO}`;
  ctx.fillText("CUSTOMER & DELIVERY", leftX, ly);
  ly += 22;

  ctx.fillStyle = BRAND_COLORS.ink;
  ctx.font = `600 15px ${FONT_SANS}`;
  nameLines.forEach((line) => {
    ctx.fillText(line, leftX, ly);
    ly += 20;
  });

  ctx.fillStyle = BRAND_COLORS.burgundy;
  ctx.font = `500 13px ${FONT_MONO}`;
  ctx.fillText(normalizedPhone, leftX, ly + 2);
  ly += 26;

  ctx.fillStyle = BRAND_COLORS.inkSubtle;
  ctx.font = `600 10px ${FONT_MONO}`;
  ctx.fillText("DELIVERY ADDRESS", leftX, ly);
  ly += 18;

  ctx.fillStyle = BRAND_COLORS.inkMuted;
  ctx.font = `400 13px ${FONT_SANS}`;
  addressLines.forEach((line) => {
    ctx.fillText(line, leftX, ly);
    ly += 18;
  });

  // RIGHT COLUMN: Items + Compact Pricing Strip
  let ry = bodyTop + 10;
  ctx.fillStyle = BRAND_COLORS.sageDeep;
  ctx.font = `600 11px ${FONT_MONO}`;
  ctx.fillText(
    `ITEMS (${totalQty} ${totalQty === 1 ? "ITEM" : "ITEMS"})`,
    rightColX,
    ry
  );

  ctx.textAlign = "right";
  ctx.fillStyle = BRAND_COLORS.burgundy;
  ctx.fillText(`${PRODUCT_DISCOUNT_LABEL} APPLIED`, contentRight, ry);
  ctx.textAlign = "left";
  ry += 16;

  measuredItems.forEach(({ item, titleLines, rowHeight }, idx) => {
    const thumbX = rightColX;
    const thumbY = ry + 4;

    ctx.fillStyle = BRAND_COLORS.surfaceAlt;
    ctx.fillRect(thumbX, thumbY, thumbW, thumbH);
    const loadedImg = itemImageMap.get(item.image);
    if (loadedImg) {
      ctx.save();
      ctx.beginPath();
      ctx.rect(thumbX, thumbY, thumbW, thumbH);
      ctx.clip();
      drawCoverImageTop(ctx, loadedImg, thumbX, thumbY, thumbW, thumbH);
      ctx.restore();
    }
    ctx.strokeStyle = BRAND_COLORS.border;
    ctx.strokeRect(thumbX + 0.5, thumbY + 0.5, thumbW - 1, thumbH - 1);

    const tx = thumbX + thumbW + 14;
    let ty = ry + 17;

    ctx.fillStyle = BRAND_COLORS.ink;
    ctx.font = `600 14px ${FONT_SANS}`;
    titleLines.forEach((line) => {
      ctx.fillText(line, tx, ty);
      ty += 18;
    });

    ctx.fillStyle = BRAND_COLORS.inkMuted;
    ctx.font = `400 12px ${FONT_SANS}`;
    ctx.fillText(
      `${item.colorName} · Size ${item.size} · Qty ${item.quantity} · ${formatINR(item.price)} each`,
      tx,
      ty + 2
    );

    // Line total & strikethrough original on right
    const unitOrig = getDisplayOriginalPrice(item.price);
    ctx.textAlign = "right";
    ctx.fillStyle = BRAND_COLORS.ink;
    ctx.font = `700 14px ${FONT_SANS}`;
    ctx.fillText(formatINR(item.price * item.quantity), contentRight, ry + 20);

    if (unitOrig > item.price) {
      ctx.fillStyle = BRAND_COLORS.inkSubtle;
      ctx.font = `400 11px ${FONT_SANS}`;
      const origLine = formatINR(unitOrig * item.quantity);
      const origW = ctx.measureText(origLine).width;
      ctx.textAlign = "left";
      drawStrikethroughText(ctx, origLine, contentRight - origW, ry + 37, 11);
    }
    ctx.textAlign = "left";

    ry += rowHeight;

    if (idx < measuredItems.length - 1) {
      ctx.strokeStyle = BRAND_COLORS.border;
      ctx.beginPath();
      ctx.moveTo(rightColX, ry - 4);
      ctx.lineTo(contentRight, ry - 4);
      ctx.stroke();
    }
  });

  // Compact Pricing Summary Bar at bottom of Right Column
  const barY = ry + 6;
  ctx.fillStyle = BRAND_COLORS.surfaceAlt;
  ctx.fillRect(rightColX, barY, rightColW, totalsBarH);
  ctx.strokeStyle = BRAND_COLORS.borderStrong;
  ctx.strokeRect(rightColX + 0.5, barY + 0.5, rightColW - 1, totalsBarH - 1);

  const shippingLabel =
    input.pricing.shippingCharge === 0
      ? "FREE"
      : formatINR(input.pricing.shippingCharge);

  ctx.fillStyle = BRAND_COLORS.inkMuted;
  ctx.font = `500 12px ${FONT_SANS}`;
  ctx.fillText(
    `Product Subtotal: ${formatINR(input.pricing.subtotal)}`,
    rightColX + 14,
    barY + 22
  );

  if (input.pricing.discount > 0) {
    ctx.fillStyle = BRAND_COLORS.burgundy;
    ctx.fillText(
      `Discount (5% OFF): -${formatINR(input.pricing.discount)}`,
      rightColX + 14,
      barY + 42
    );
    ctx.fillStyle = BRAND_COLORS.inkMuted;
    ctx.fillText(`Shipping Charge: ${shippingLabel}`, rightColX + 14, barY + 62);
  } else {
    ctx.fillText(`Shipping Charge: ${shippingLabel}`, rightColX + 14, barY + 44);
  }

  ctx.textAlign = "right";
  ctx.fillStyle = BRAND_COLORS.inkSubtle;
  ctx.font = `600 10px ${FONT_MONO}`;
  ctx.fillText("FINAL PAYABLE", contentRight - 14, barY + 22);

  ctx.fillStyle = BRAND_COLORS.burgundy;
  ctx.font = `700 20px ${FONT_SANS}`;
  ctx.fillText(
    formatINR(input.pricing.finalTotal),
    contentRight - 14,
    barY + (input.pricing.discount > 0 ? 52 : 47)
  );
  ctx.textAlign = "left";

  const blob = await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (result) => {
        if (result) resolve(result);
        else reject(new Error("Failed to encode order summary PNG."));
      },
      "image/png",
      1
    );
  });

  const safeRef = input.orderRef.replace(/[^A-Za-z0-9-_]/g, "");
  const filename = `THE-ITERATE-Order-${safeRef}.png`;
  const file = new File([blob], filename, { type: "image/png" });
  const objectUrl = URL.createObjectURL(blob);
  const dataUrl = canvas.toDataURL("image/png");

  return {
    blob,
    file,
    objectUrl,
    dataUrl,
    filename,
  };
}
