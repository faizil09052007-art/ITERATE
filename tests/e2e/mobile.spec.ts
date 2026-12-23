import { expect, test } from "@playwright/test";

test("mobile catalog size guide, navigation, owner links, and layout remain usable without overflow", async ({
  page,
}) => {
  await page.goto("/shop");
  await page.waitForLoadState("networkidle");
  await expect(page.locator('a[href^="/product/"]').first()).toBeVisible();

  // Filters and Sort dropdown removed; Size Guide replaces them
  await expect(page.getByRole("button", { name: /Filters/i })).toHaveCount(0);
  await expect(page.getByLabel("Sort products")).toHaveCount(0);

  await page.getByRole("button", { name: "Size Guide" }).click();
  await expect(
    page.getByRole("heading", { name: "Size Guide" })
  ).toBeVisible();

  await page.getByRole("tab", { name: "Shirt", exact: true }).click();
  await expect(page.getByText("38–39\"").first()).toBeVisible();
  await expect(
    page.getByRole("heading", { name: "Shirt Measurement Guide", exact: true })
  ).toBeVisible();
  await expect(page.getByText("Follow arrows A–D")).toBeVisible();
  await expect(
    page.getByRole("img", { name: /Front-view shirt illustration/i })
  ).toBeVisible();

  await page.getByRole("tab", { name: "T-Shirt", exact: true }).click();
  await expect(
    page.getByRole("heading", { name: "T-Shirt Measurement Guide", exact: true })
  ).toBeVisible();
  await expect(page.getByText("Follow arrows A–D")).toBeVisible();
  await page.getByRole("button", { name: "CM", exact: true }).click();
  await expect(page.getByText("97–99 cm").first()).toBeVisible();
  await expect(
    page.getByRole("img", { name: /Front-view T-shirt illustration/i })
  ).toBeVisible();

  await page.getByRole("tab", { name: "Pant", exact: true }).click();
  await expect(page.getByText("77.5 cm").first()).toBeVisible();
  await page.getByRole("button", { name: "Inches", exact: true }).click();
  await expect(page.getByText("30.5\"").first()).toBeVisible();
  await expect(
    page.getByRole("heading", { name: "Pant Measurement Guide", exact: true })
  ).toBeVisible();
  await expect(page.getByText("Follow arrows A–E")).toBeVisible();
  await expect(
    page.getByRole("img", { name: /Front-view pant illustration/i })
  ).toBeVisible();

  await page.getByRole("button", { name: "Close size guide" }).click();

  await page.goto("/");
  await page.waitForLoadState("networkidle");
  const mobileKural = page.getByRole("region", { name: "திருக்குறள்" });
  await expect(mobileKural.getByText("பொருள்:")).toBeVisible();
  await expect(
    mobileKural.getByRole("link", { name: /Discover All Garments/i })
  ).toBeVisible();
  await page.getByRole("button", { name: "Open navigation menu" }).click();
  await expect(
    page.getByRole("dialog", { name: "Mobile navigation" })
  ).toBeVisible();
  await expect(
    page.getByRole("link", { name: "Shop", exact: true })
  ).toBeVisible();
  await expect(page.locator('a[href="/profile"]')).toHaveCount(0);
  await expect(
    page.getByRole("dialog", { name: "Mobile navigation" }).getByText("@theiterate.in")
  ).toBeVisible();
  await page.getByRole("button", { name: "Close navigation menu" }).click();

  // Wishlist page omits browser-storage technical copy
  await page.goto("/wishlist");
  await expect(page.getByText(/Saved in your browser/i)).toHaveCount(0);

  // Contact page WhatsApp & Instagram
  await page.goto("/contact");
  await expect(
    page.locator('a[href^="https://wa.me/917339550013"]').first()
  ).toBeVisible();
  await expect(
    page
      .locator(
        'a[href="https://www.instagram.com/theiterate.in?jplx=MXc2NGNydHltZWJxbA%3D%3D&utm_source=qr"]'
      )
      .first()
  ).toBeVisible();

  // Mobile product PIN verification (Perundurai ₹49 base shipping, FREE here due to >= ₹1,999 order) + 5% discount checkout flow
  await page.goto("/product/the-alibaug-pure-linen-shirt");
  await expect(page.getByText("15% OFF").first()).toBeVisible();
  await page.getByRole("button", { name: "M", exact: true }).click();
  await page.locator("#pdp-pincode").fill("638052");
  await page.getByRole("button", { name: "Check Availability" }).click();
  await expect(
    page.getByText("Delivery available in Perundurai, Tamil Nadu.")
  ).toBeVisible();
  await page.getByRole("button", { name: "Add to Bag", exact: true }).click();
  await page.getByRole("link", { name: "View Bag" }).click();
  await expect(page).toHaveURL(/\/cart$/);
  await page
    .locator("#content")
    .getByRole("link", { name: "Proceed to Buy" })
    .click();
  await expect(page).toHaveURL(/\/checkout$/);
  await expect(
    page.getByRole("heading", { name: /Complete Your Order/i })
  ).toBeVisible();
  await expect(page.getByText("FREE", { exact: true }).first()).toBeVisible();
  await expect(page.getByText("-₹214.50").first()).toBeVisible();
  await expect(page.getByText("₹4,075.50").first()).toBeVisible();

  await page.getByLabel(/Full Name/i).fill("Mobile Buyer");
  await page.getByLabel(/Street Address/i).fill("15 Kovai Main Road");
  await page.getByLabel(/Town \/ City/i).fill("Perundurai");
  await page.getByLabel(/State/i).fill("Tamil Nadu");
  await page.locator("#checkout-pincode").fill("638052");
  await page.getByLabel(/Phone Number \(India\)/i).fill("9876543211");

  await page.evaluate(() => {
    (window as unknown as { __capturedWaUrl?: string }).__capturedWaUrl = "";
    window.open = ((url?: string | URL) => {
      (window as unknown as { __capturedWaUrl?: string }).__capturedWaUrl =
        String(url ?? "");
      return null;
    }) as typeof window.open;
  });

  await page.getByRole("button", { name: /^Place Order$/i }).click();
  const dialog = page.getByRole("dialog", { name: /Confirm Your Order/i });
  await expect(dialog).toBeVisible();
  await dialog.getByRole("button", { name: /^Confirm Order$/i }).click();

  await expect(
    page.locator('img[alt^="Order summary image"]')
  ).toHaveCount(0);
  await expect(
    page.getByRole("button", { name: /Share on WhatsApp/i })
  ).toHaveCount(0);
  await expect(
    page.getByRole("link", { name: /^Download Order Image$/i })
  ).toBeVisible();
  const mobileWaLink = page.getByRole("link", { name: /^Open WhatsApp Chat$/i });
  await expect(mobileWaLink).toBeVisible();
  const mobileWaHref = await mobileWaLink.getAttribute("href");
  expect(mobileWaHref).toContain("https://wa.me/917339550013?text=");
  const mobileDecoded = decodeURIComponent(mobileWaHref!.split("?text=")[1]);
  expect(mobileDecoded).toContain("THE ITERATE – NEW ORDER");
  expect(mobileDecoded).toContain("Locality: Perundurai, Tamil Nadu");
  expect(mobileDecoded).toContain("Perundurai, Tamil Nadu – 638052");
  expect(mobileDecoded).toContain("Discount (5%): -₹214.50");
  expect(mobileDecoded).toContain("Shipping: FREE");
  expect(mobileDecoded).toContain("Total Amount: ₹4,075.50");
  expect(mobileDecoded).toContain(
    "Order Summary Image: Please find the attached order image."
  );

  await expect(
    page.getByText(/Thank you for choosing THE ITERATE! Our team will contact you shortly/i)
  ).toBeVisible();

  const overflow = await page.evaluate(
    () =>
      document.documentElement.scrollWidth >
      document.documentElement.clientWidth
  );
  expect(overflow).toBe(false);
});
