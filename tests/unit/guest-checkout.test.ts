import assert from "node:assert/strict";
import { test } from "node:test";
import {
  formatINR,
  getDiscountPercentage,
  getDisplayOriginalPrice,
} from "../../src/lib/format";
import { calculateGuestOrderPricing } from "../../src/lib/pricing";
import {
  lookupTamilNaduPincode,
  signPincodeVerificationToken,
  verifyPincodeVerificationToken,
} from "../../src/lib/server/tamil-nadu-pincode";
import {
  buildWhatsAppOrderUrl,
  isValidIndianPinCode,
  normalizeIndianPhone,
} from "../../src/lib/whatsapp";

test("15% product display discount formula preserves configured selling price and rounds original price", () => {
  assert.equal(getDisplayOriginalPrice(500), 588);
  assert.equal(getDisplayOriginalPrice(4290), 5047);
  assert.equal(getDiscountPercentage(500), 15);
  assert.equal(getDiscountPercentage(4290), 15);
});

test("district-wise shipping applies for orders below ₹1,999 including ₹49 for Perundurai", () => {
  // Subtotal = 1,500 (< 1,999): district rates apply, discount = 0
  // Even if stale/spoofed isFreeShipping: true is passed, Perundurai pays standard ₹49 below ₹1,999
  const perundurai = calculateGuestOrderPricing(
    [{ price: 1500, quantity: 1 }],
    { pincode: "638052", district: "ERODE", isFreeShipping: true }
  );
  assert.equal(perundurai.discount, 0);
  assert.equal(perundurai.shippingCharge, 49);
  assert.equal(perundurai.isFreeShipping, false);
  assert.equal(perundurai.freeShippingReason, null);
  assert.equal(perundurai.finalTotal, 1549);

  const chennai = calculateGuestOrderPricing(
    [{ price: 1500, quantity: 1 }],
    { pincode: "600001", district: "CHENNAI" }
  );
  assert.equal(chennai.discount, 0);
  assert.equal(chennai.shippingCharge, 69);
  assert.equal(chennai.finalTotal, 1569);

  const kanniyakumari = calculateGuestOrderPricing(
    [{ price: 1500, quantity: 1 }],
    { pincode: "629001", district: "KANNIYAKUMARI" }
  );
  assert.equal(kanniyakumari.discount, 0);
  assert.equal(kanniyakumari.shippingCharge, 69);
  assert.equal(kanniyakumari.finalTotal, 1569);

  const thiruvarur = calculateGuestOrderPricing(
    [{ price: 1500, quantity: 1 }],
    { pincode: "610001", district: "THIRUVARUR" }
  );
  assert.equal(thiruvarur.discount, 0);
  assert.equal(thiruvarur.shippingCharge, 59);
  assert.equal(thiruvarur.finalTotal, 1559);

  const trichy = calculateGuestOrderPricing(
    [{ price: 1500, quantity: 1 }],
    { pincode: "621218", district: "TIRUCHIRAPPALLI" }
  );
  assert.equal(trichy.discount, 0);
  assert.equal(trichy.shippingCharge, 49);
  assert.equal(trichy.finalTotal, 1549);

  // Other places in Erode district also get ₹49 shipping below ₹1,999
  const erodeOther = calculateGuestOrderPricing(
    [{ price: 1998, quantity: 1 }],
    { pincode: "638060", district: "ERODE" }
  );
  assert.equal(erodeOther.discount, 0);
  assert.equal(erodeOther.shippingCharge, 49);
  assert.equal(erodeOther.finalTotal, 2047);
});

test("orders >= ₹1,999 receive FREE shipping and orders >= ₹2,499 receive automatic 5% discount", () => {
  // ₹1,999: FREE shipping, ₹0 discount
  const at1999 = calculateGuestOrderPricing(
    [{ price: 1999, quantity: 1 }],
    { pincode: "600001", district: "CHENNAI" }
  );
  assert.equal(at1999.discount, 0);
  assert.equal(at1999.shippingCharge, 0);
  assert.equal(at1999.isFreeShipping, true);
  assert.equal(at1999.finalTotal, 1999);

  // ₹2,000: FREE shipping, ₹0 discount
  const at2000 = calculateGuestOrderPricing(
    [{ price: 2000, quantity: 1 }],
    { pincode: "600001", district: "CHENNAI" }
  );
  assert.equal(at2000.discount, 0);
  assert.equal(at2000.shippingCharge, 0);
  assert.equal(at2000.finalTotal, 2000);

  // ₹2,498: FREE shipping, ₹0 discount
  const at2498 = calculateGuestOrderPricing(
    [{ price: 2498, quantity: 1 }],
    { pincode: "600001", district: "CHENNAI" }
  );
  assert.equal(at2498.discount, 0);
  assert.equal(at2498.shippingCharge, 0);
  assert.equal(at2498.finalTotal, 2498);

  // ₹2,499: FREE shipping, 5% discount (₹124.95)
  const at2499 = calculateGuestOrderPricing(
    [{ price: 2499, quantity: 1 }],
    { pincode: "600001", district: "CHENNAI" }
  );
  assert.equal(at2499.subtotal, 2499);
  assert.equal(at2499.discount, 124.95);
  assert.equal(at2499.discountedSubtotal, 2374.05);
  assert.equal(at2499.shippingCharge, 0);
  assert.equal(at2499.isFreeShipping, true);
  assert.equal(at2499.finalTotal, 2374.05);
  assert.equal(formatINR(at2499.discount), "₹124.95");
  assert.equal(formatINR(at2499.finalTotal), "₹2,374.05");

  // ₹3,000: FREE shipping, 5% discount (₹150)
  const at3000 = calculateGuestOrderPricing(
    [{ price: 3000, quantity: 1 }],
    { pincode: "600001", district: "CHENNAI" }
  );
  assert.equal(at3000.subtotal, 3000);
  assert.equal(at3000.discount, 150);
  assert.equal(at3000.discountedSubtotal, 2850);
  assert.equal(at3000.shippingCharge, 0);
  assert.equal(at3000.isFreeShipping, true);
  assert.equal(at3000.finalTotal, 2850);
  assert.equal(formatINR(at3000.discount), "₹150");

  // Empty cart
  const empty = calculateGuestOrderPricing([], {
    pincode: "600001",
    district: "CHENNAI",
  });
  assert.equal(empty.subtotal, 0);
  assert.equal(empty.discount, 0);
  assert.equal(empty.shippingCharge, 0);
  assert.equal(empty.finalTotal, 0);
});

test("Indian phone normalization and PIN code validation enforce valid formats", () => {
  assert.equal(normalizeIndianPhone("9876543210"), "+91 9876543210");
  assert.equal(normalizeIndianPhone("+91 98765 43210"), "+91 9876543210");
  assert.equal(normalizeIndianPhone("09876543210"), "+91 9876543210");
  assert.equal(normalizeIndianPhone("1234567890"), null);

  assert.equal(isValidIndianPinCode("600001"), true);
  assert.equal(isValidIndianPinCode("040001"), false);
  assert.equal(isValidIndianPinCode("40001"), false);
});

test("WhatsApp order URL encodes customer, items, 5% discount, and FREE shipping", () => {
  const items = [
    {
      key: "itr-sh-001:sage:M",
      productId: "itr-sh-001",
      slug: "the-alibaug-pure-linen-shirt",
      name: "The Alibaug Pure Linen Shirt",
      category: "shirts" as const,
      price: 4290,
      colorId: "sage",
      colorName: "Muted Sage",
      colorHex: "#A5A79B",
      size: "M" as const,
      quantity: 1,
      image: "/images/shirt-linen-sage.jpg",
    },
  ];
  const pricing = calculateGuestOrderPricing(items, {
    pincode: "600001",
    district: "CHENNAI",
  });
  const { url, message } = buildWhatsAppOrderUrl({
    orderRef: "ITR-261217-1234",
    orderDate: "17 Dec 2026, 12:15 AM",
    locality: "Chennai G.P.O.",
    customer: {
      fullName: "Arjun Mehta",
      country: "India",
      streetAddress: "42 Anna Salai",
      apartmentOrLandmark: "Flat 3B",
      city: "Chennai",
      state: "Tamil Nadu",
      pinCode: "600001",
      phone: "9876543210",
    },
    items,
    pricing,
  });

  assert.ok(url.startsWith("https://wa.me/917339550013?text="));
  assert.ok(message.includes("THE ITERATE – NEW ORDER"));
  assert.ok(message.includes("Subtotal: ₹4,290"));
  assert.ok(message.includes("Discount (5%): -₹214.50"));
  assert.ok(message.includes("Shipping: FREE"));
  assert.ok(message.includes("Total Amount: ₹4,075.50"));
  assert.ok(
    message.endsWith("Order Summary Image: Please find the attached order image.")
  );
});

test("Tamil Nadu PIN code lookup resolves exact localities and district-wise shipping", () => {
  const perundurai = lookupTamilNaduPincode("638052");
  assert.equal(perundurai.serviceable, true);
  assert.equal(perundurai.district, "ERODE");
  assert.equal(perundurai.locality, "Perundurai");
  assert.equal(perundurai.isFreeShipping, false);
  assert.equal(perundurai.shippingCharge, 49);

  const chennai = lookupTamilNaduPincode("600001");
  assert.equal(chennai.serviceable, true);
  assert.equal(chennai.district, "CHENNAI");
  assert.equal(chennai.locality, "Chennai G.P.O.");
  assert.equal(chennai.shippingCharge, 69);

  const kanniyakumari = lookupTamilNaduPincode("629001");
  assert.equal(kanniyakumari.serviceable, true);
  assert.equal(kanniyakumari.district, "KANNIYAKUMARI");
  assert.equal(kanniyakumari.locality, "Nagercoil");
  assert.equal(kanniyakumari.shippingCharge, 69);

  const thiruvarur = lookupTamilNaduPincode("610001");
  assert.equal(thiruvarur.serviceable, true);
  assert.equal(thiruvarur.district, "THIRUVARUR");
  assert.equal(thiruvarur.locality, "Tiruvarur");
  assert.equal(thiruvarur.shippingCharge, 59);

  const pin621218 = lookupTamilNaduPincode("621218");
  assert.equal(pin621218.serviceable, true);
  assert.ok(pin621218.localities.includes("Melavalady"));
  assert.equal(pin621218.shippingCharge, 49);

  const erodeOther = lookupTamilNaduPincode("638060");
  assert.equal(erodeOther.serviceable, true);
  assert.equal(erodeOther.locality, "Thoppupalayam");
  assert.equal(erodeOther.isFreeShipping, false);
  assert.equal(erodeOther.shippingCharge, 49);

  // Non-Tamil Nadu PINs
  assert.equal(lookupTamilNaduPincode("605001").serviceable, false);
  assert.equal(lookupTamilNaduPincode("695001").serviceable, false);
  assert.equal(lookupTamilNaduPincode("400001").serviceable, false);
});

test("PIN code HMAC verification tokens bind strictly to PIN code and expiry", async () => {
  const now = 1_700_000_000_000;
  const token = await signPincodeVerificationToken("600001", now);

  assert.equal(
    await verifyPincodeVerificationToken(token, "600001", now + 1000),
    true
  );
  assert.equal(
    await verifyPincodeVerificationToken(token, "641001", now + 1000),
    false
  );
  assert.equal(
    await verifyPincodeVerificationToken(`${token}tampered`, "600001", now + 1000),
    false
  );
  assert.equal(
    await verifyPincodeVerificationToken(
      token,
      "600001",
      now + 25 * 60 * 60 * 1000
    ),
    false
  );
});
