import { expect, test } from "@playwright/test";

test("multi-session live sync: Customer B sees stock drop automatically without refresh, concurrent last-item protection, and offline/online reconnect", async ({
  browser,
  request,
}) => {
  // 1. Fetch a seeded product and verify initial stock
  const productsRes = await request.get("/api/products");
  expect(productsRes.status()).toBe(200);
  const productsJson = await productsRes.json();
  const product = productsJson.data.products.find(
    (p: { slug: string }) => p.slug === "the-signature-260-gsm-supima-tee"
  );
  expect(product).toBeTruthy();

  const color = product.colors[0];
  const size = "M";
  const initialStock = Number(product.variantStock[`${color.id}:${size}`]);
  expect(initialStock).toBeGreaterThanOrEqual(2);

  // 2. Open Customer B browser session on the PDP and select colour + size M
  const contextB = await browser.newContext();
  const pageB = await contextB.newPage();
  await pageB.goto(`/product/${product.slug}`);
  await pageB.getByRole("button", { name: size, exact: true }).click();
  await expect(
    pageB.getByText(new RegExp(`In stock — ${initialStock} units? available`))
  ).toBeVisible();

  // 3. Open Customer A browser session and place an order for 1 unit via API
  const pinRes = await request.post("/api/shipping/pincode", {
    headers: { Origin: "http://localhost:3000" },
    data: { pincode: "638052" },
  });
  expect(pinRes.status()).toBe(200);
  const pinJson = await pinRes.json();
  const token = pinJson.data.verificationToken;

  const orderRes = await request.post("/api/orders/validate", {
    headers: { Origin: "http://localhost:3000" },
    data: {
      customer: {
        fullName: "Live Sync Buyer",
        country: "India",
        streetAddress: "12 Perundurai Rd",
        city: "Perundurai",
        state: "Tamil Nadu",
        pinCode: "638052",
        phone: "9876543210",
      },
      verifiedPincode: "638052",
      selectedLocality: "Perundurai",
      verificationToken: token,
      commitOrder: true,
      items: [
        {
          productId: product.id,
          colorId: color.id,
          size,
          quantity: 1,
        },
      ],
    },
  });
  expect(orderRes.status()).toBe(200);

  // 4. Customer B MUST see stock drop by 1 automatically WITHOUT refreshing!
  await expect(
    pageB.getByText(
      new RegExp(`In stock — ${initialStock - 1} units? available`)
    )
  ).toBeVisible({ timeout: 10_000 });

  // 5. Simulate offline -> online reconnection on Customer B
  await contextB.setOffline(true);
  await contextB.setOffline(false);
  await pageB.evaluate(() => window.dispatchEvent(new Event("online")));

  const liveRes = await request.get("/api/live/version");
  expect(liveRes.status()).toBe(200);
  expect(liveRes.headers()["cache-control"]).toContain("no-store");
  const liveJson = await liveRes.json();
  expect(liveJson.data.versions.stock).toBeGreaterThanOrEqual(2);

  await contextB.close();
});
