import { expect, test } from "@playwright/test";

test("health endpoint reports connected D1/SQLite guest WhatsApp order mode", async ({
  request,
}) => {
  const response = await request.get("/api/health");
  expect(response.status()).toBe(200);
  const json = await response.json();
  expect(json.ok).toBe(true);
  expect(json.data.mode).toBe("guest-whatsapp-order");
  expect(json.data.databaseConfigured).toBe(true);
  expect(json.data.databaseConnected).toBe(true);
  expect(json.data.orderConfirmation).toEqual({
    whatsapp: true,
    codSelection: false,
    onlinePayment: false,
  });
  expect(json.data.rules).toEqual({
    discountPercent: 15,
    standardShippingINR: 49,
    freeShippingThresholdINR: 1999,
    orderDiscountThresholdINR: 2499,
    orderDiscountPercent: 5,
  });
});

test("D1 catalog endpoints return all 3 categories and 12 products", async ({
  request,
}) => {
  const catRes = await request.get("/api/categories");
  expect(catRes.status()).toBe(200);
  const catJson = await catRes.json();
  expect(catJson.ok).toBe(true);
  expect(catJson.data.source).toBe("database");
  expect(catJson.data.categories).toHaveLength(3);

  const prodRes = await request.get("/api/products");
  expect(prodRes.status()).toBe(200);
  const prodJson = await prodRes.json();
  expect(prodJson.ok).toBe(true);
  expect(prodJson.data.source).toBe("database");
  expect(prodJson.data.total).toBe(12);
  expect(prodJson.data.products).toHaveLength(12);

  const detailRes = await request.get(
    "/api/products/the-alibaug-pure-linen-shirt"
  );
  expect(detailRes.status()).toBe(200);
  const detailJson = await detailRes.json();
  expect(detailJson.ok).toBe(true);
  expect(detailJson.data.product.sku).toBe("ITR-SH-0101");
  expect(detailJson.data.product.price).toBe(4290);
  expect(detailJson.data.product.colors.length).toBeGreaterThanOrEqual(3);
  expect(detailJson.data.related.length).toBeGreaterThan(0);
});

test("removed customer account routes return 404", async ({ request }) => {
  const profileRes = await request.get("/profile");
  expect(profileRes.status()).toBe(404);

  const authMeRes = await request.get("/api/auth/me");
  expect(authMeRes.status()).toBe(404);
});

test("Tamil Nadu PIN code lookup and backend order validation enforce locality & dynamic shipping", async ({
  request,
}) => {
  // 1. Perundurai (638052) returns exact locality + standard ₹49 Erode district shipping
  const perunduraiRes = await request.post("/api/shipping/pincode", {
    data: { pincode: "638052" },
  });
  expect(perunduraiRes.status()).toBe(200);
  const perunduraiJson = await perunduraiRes.json();
  expect(perunduraiJson.ok).toBe(true);
  expect(perunduraiJson.data.serviceable).toBe(true);
  expect(perunduraiJson.data.locality).toBe("Perundurai");
  expect(perunduraiJson.data.isFreeShipping).toBe(false);
  expect(perunduraiJson.data.shippingCharge).toBe(49);
  expect(perunduraiJson.data.message).toBe(
    "Delivery available in Perundurai, Tamil Nadu."
  );

  // 2. 621218 returns multiple post offices including Melavalady + ₹49 base shipping
  const melRes = await request.post("/api/shipping/pincode", {
    data: { pincode: "621218" },
  });
  expect(melRes.status()).toBe(200);
  const melJson = await melRes.json();
  expect(melJson.data.serviceable).toBe(true);
  expect(melJson.data.localities).toContain("Melavalady");
  expect(melJson.data.isFreeShipping).toBe(false);
  expect(melJson.data.shippingCharge).toBe(49);

  // 3. Chennai (600001) returns Chennai G.P.O. + ₹69 district shipping
  const tnRes = await request.post("/api/shipping/pincode", {
    data: { pincode: "600001" },
  });
  expect(tnRes.status()).toBe(200);
  const tnJson = await tnRes.json();
  expect(tnJson.ok).toBe(true);
  expect(tnJson.data.serviceable).toBe(true);
  expect(tnJson.data.locality).toBe("Chennai G.P.O.");
  expect(tnJson.data.isFreeShipping).toBe(false);
  expect(tnJson.data.shippingCharge).toBe(69);
  expect(tnJson.data.state).toBe("TAMIL NADU");
  expect(tnJson.data.verificationToken).toBeTruthy();

  // 3b. Kanniyakumari (629001) = ₹69; Thiruvarur (610001) = ₹59
  const kkRes = await request.post("/api/shipping/pincode", {
    data: { pincode: "629001" },
  });
  const kkJson = await kkRes.json();
  expect(kkJson.data.locality).toBe("Nagercoil");
  expect(kkJson.data.shippingCharge).toBe(69);

  const tvrRes = await request.post("/api/shipping/pincode", {
    data: { pincode: "610001" },
  });
  const tvrJson = await tvrRes.json();
  expect(tvrJson.data.locality).toBe("Tiruvarur");
  expect(tvrJson.data.shippingCharge).toBe(59);

  // 4. Non-Tamil Nadu PIN (including 605001 Puducherry & 400001 Mumbai) returns serviceable: false
  for (const nonTnPin of ["605001", "400001", "695001"]) {
    const res = await request.post("/api/shipping/pincode", {
      data: { pincode: nonTnPin },
    });
    expect(res.status()).toBe(200);
    const json = await res.json();
    expect(json.ok).toBe(true);
    expect(json.data.serviceable).toBe(false);
    expect(json.data.message).toBe(
      "Sorry! We currently deliver only within Tamil Nadu."
    );
  }

  // 5. Invalid format rejected with 400
  const invalidRes = await request.post("/api/shipping/pincode", {
    data: { pincode: "12345" },
  });
  expect(invalidRes.status()).toBe(400);
  expect((await invalidRes.json()).error).toBe(
    "Please enter a valid 6-digit PIN code."
  );

  // Fetch a real catalog product ID & color from D1 (4290 > 2000 -> 20% OFF + FREE shipping)
  const sampleRes = await request.get(
    "/api/products/the-alibaug-pure-linen-shirt"
  );
  expect(sampleRes.status()).toBe(200);
  const sampleProduct = (await sampleRes.json()).data.product;
  const sampleItem = {
    productId: sampleProduct.id,
    colorId: sampleProduct.colors[0].id,
    size: "M",
    quantity: 1,
  };

  // 6. Backend recalculates 5% discount + FREE shipping (>= ₹2,499) for both Perundurai & 621218 Melavalady,
  // and verifies ₹2,190 (between ₹1,999 and ₹2,498) gets FREE shipping + ₹0 discount.
  const expectedDiscount = Number((sampleProduct.price * 0.05).toFixed(2));
  const expectedFinal = Number((sampleProduct.price - expectedDiscount).toFixed(2));

  const supimaRes = await request.get(
    "/api/products/the-signature-260-gsm-supima-tee"
  );
  expect(supimaRes.status()).toBe(200);
  const supimaProduct = (await supimaRes.json()).data.product;
  const supimaOrderRes = await request.post("/api/orders/validate", {
    data: {
      customer: {
        fullName: "Mid Tier Buyer",
        country: "India",
        streetAddress: "12 Anna Salai",
        city: "Chennai",
        state: "Tamil Nadu",
        pinCode: "600001",
        phone: "9876543210",
      },
      verifiedPincode: "600001",
      selectedLocality: "Chennai G.P.O.",
      verificationToken: tnJson.data.verificationToken,
      items: [
        {
          productId: supimaProduct.id,
          colorId: supimaProduct.colors[0].id,
          size: "M",
          quantity: 1,
        },
      ],
    },
  });
  expect(supimaOrderRes.status()).toBe(200);
  const supimaOrderJson = await supimaOrderRes.json();
  expect(supimaOrderJson.data.shippingCharge).toBe(0);
  expect(supimaOrderJson.data.discount).toBe(0);
  expect(supimaOrderJson.data.pricing.finalTotal).toBe(supimaProduct.price);

  // 6b. Perundurai (< ₹1,999 order if catalog has an item below threshold) pays ₹49 shipping
  const subThresholdRes = await request.get("/api/products");
  const subThresholdProducts = (await subThresholdRes.json()).data.products as Array<{
    id: string;
    price: number;
    colors: Array<{ id: string }>;
    sizes: string[];
  }>;
  const subItem = subThresholdProducts.find((p) => p.price < 1999);
  if (subItem) {
    const subOrderRes = await request.post("/api/orders/validate", {
      data: {
        customer: {
          fullName: "Perundurai SubThreshold Buyer",
          country: "India",
          streetAddress: "10 Kovai Road",
          city: "Perundurai",
          state: "Tamil Nadu",
          pinCode: "638052",
          phone: "9876543210",
        },
        verifiedPincode: "638052",
        selectedLocality: "Perundurai",
        verificationToken: perunduraiJson.data.verificationToken,
        items: [
          {
            productId: subItem.id,
            colorId: subItem.colors[0].id,
            size: subItem.sizes[0] || "M",
            quantity: 1,
          },
        ],
      },
    });
    expect(subOrderRes.status()).toBe(200);
    const subOrderJson = await subOrderRes.json();
    expect(subOrderJson.data.shippingCharge).toBe(49);
    expect(subOrderJson.data.isFreeShipping).toBe(false);
    expect(subOrderJson.data.pricing.finalTotal).toBe(subItem.price + 49);
  }

  const perunduraiOrderRes = await request.post("/api/orders/validate", {
    data: {
      customer: {
        fullName: "Perundurai Buyer",
        country: "India",
        streetAddress: "10 Kovai Road",
        city: "Perundurai",
        state: "Tamil Nadu",
        pinCode: "638052",
        phone: "9876543210",
      },
      verifiedPincode: "638052",
      selectedLocality: "Perundurai",
      verificationToken: perunduraiJson.data.verificationToken,
      items: [sampleItem],
    },
  });
  expect(perunduraiOrderRes.status()).toBe(200);
  const perunduraiOrderJson = await perunduraiOrderRes.json();
  expect(perunduraiOrderJson.data.shippingCharge).toBe(0);
  expect(perunduraiOrderJson.data.discount).toBe(expectedDiscount);
  expect(perunduraiOrderJson.data.isFreeShipping).toBe(true);
  expect(perunduraiOrderJson.data.pricing.finalTotal).toBe(expectedFinal);

  const validOrderRes = await request.post("/api/orders/validate", {
    data: {
      customer: {
        fullName: "Arjun Kumar",
        country: "India",
        streetAddress: "3/154 Muslim Street",
        city: "Tiruchirappalli",
        state: "Tamil Nadu",
        pinCode: "621218",
        phone: "9876543210",
      },
      verifiedPincode: "621218",
      selectedLocality: "Melavalady",
      verificationToken: melJson.data.verificationToken,
      items: [sampleItem],
    },
  });
  expect(validOrderRes.status()).toBe(200);
  const validOrderJson = await validOrderRes.json();
  expect(validOrderJson.ok).toBe(true);
  expect(validOrderJson.data.valid).toBe(true);
  expect(validOrderJson.data.locality).toBe("Melavalady");
  expect(validOrderJson.data.shippingCharge).toBe(0);
  expect(validOrderJson.data.discount).toBe(expectedDiscount);
  expect(validOrderJson.data.pricing.finalTotal).toBe(expectedFinal);

  // 7. Order validation blocks non-TN PIN bypass attempt even with TN token
  const bypassPinRes = await request.post("/api/orders/validate", {
    data: {
      customer: {
        fullName: "Bypass Tester",
        country: "India",
        streetAddress: "42 Marine Drive",
        city: "Mumbai",
        state: "Maharashtra",
        pinCode: "400001",
        phone: "9876543210",
      },
      verifiedPincode: "600001",
      verificationToken: tnJson.data.verificationToken,
      items: [sampleItem],
    },
  });
  expect(bypassPinRes.status()).toBe(422);
  expect((await bypassPinRes.json()).code).toBe("PINCODE_NOT_SERVICEABLE");

  // 8. Order validation blocks forged token
  const forgedTokenRes = await request.post("/api/orders/validate", {
    data: {
      customer: {
        fullName: "Forged Token Tester",
        country: "India",
        streetAddress: "12 Anna Salai",
        city: "Chennai",
        state: "Tamil Nadu",
        pinCode: "600001",
        phone: "9876543210",
      },
      verifiedPincode: "600001",
      verificationToken: "600001.9999999999999.forgedsignature",
      items: [sampleItem],
    },
  });
  expect(forgedTokenRes.status()).toBe(422);
  expect((await forgedTokenRes.json()).code).toBe("PINCODE_TOKEN_INVALID");

  // 9. Shiprocket serviceability route also rejects non-TN PIN
  const shipRes = await request.post("/api/shipping/serviceability", {
    data: { deliveryPincode: "400001", cod: true },
  });
  expect(shipRes.status()).toBe(422);
  expect((await shipRes.json()).code).toBe("PINCODE_NOT_SERVICEABLE");
});
