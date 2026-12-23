import { expect, test } from "@playwright/test";

test("guest shopping flow: slim rotating announcement bar, brand colours, PIN locality & district rates, 20% discount, free shipping, and WhatsApp handoff", async ({
  page,
}) => {
  const consoleErrors: string[] = [];
  page.on("console", (msg) => {
    if (msg.type() === "error") {
      consoleErrors.push(msg.text());
    }
  });

  // 1. Homepage opens directly, shows 24-26px announcement bar rotating two slides & brand colours
  await page.goto("/");
  const announcementBar = page.getByRole("region", {
    name: "Promotional announcements",
  });
  await expect(announcementBar).toBeVisible();
  const barBox = await announcementBar.boundingBox();
  expect(barBox).toBeTruthy();
  expect(barBox!.height).toBeGreaterThanOrEqual(24);
  expect(barBox!.height).toBeLessThanOrEqual(26);
  await expect(
    announcementBar.getByText("FREE SHIPPING ON ORDERS ABOVE ₹1,999")
  ).toBeVisible();
  // Wait for automatic rotation (3.5s interval) to Slide 2
  await expect(
    announcementBar.getByText("GET EXTRA 5% OFF ON ORDERS ABOVE ₹2,499")
  ).toBeVisible({ timeout: 6000 });

  // Verify brand CSS tokens match THE ITERATE three-colour palette
  const palette = await page.evaluate(() => {
    const cs = getComputedStyle(document.documentElement);
    return {
      sand: cs.getPropertyValue("--iterate-sand").trim().toUpperCase(),
      burgundy: cs.getPropertyValue("--iterate-burgundy").trim().toUpperCase(),
      charcoal: cs.getPropertyValue("--iterate-charcoal").trim().toUpperCase(),
      ink: cs.getPropertyValue("--iterate-ink").trim().toUpperCase(),
    };
  });
  expect(palette).toEqual({
    sand: "#E8D2B5",
    burgundy: "#590907",
    charcoal: "#252321",
    ink: "#252321",
  });

  await expect(
    page.getByRole("heading", { name: /Tailored To Iterate/i })
  ).toBeVisible();
  await expect(page.getByText("Confidence begins with how")).toBeVisible();
  await expect(page.getByText("you present yourself")).toBeVisible();
  await expect(page.getByText('"ஆள் பாதி ஆடை பாதி."')).toBeVisible();
  const kuralSection = page.getByRole("region", { name: "திருக்குறள்" });
  await expect(
    kuralSection.getByText("உருவுகண்டு எள்ளாமை வேண்டும் உருள்பெருந்தேர்க்கு")
  ).toBeVisible();
  await expect(
    kuralSection.getByText("அச்சாணி அன்னார் உடைத்து.")
  ).toBeVisible();
  await expect(kuralSection.getByText("– திருவள்ளுவர்")).toBeVisible();
  await expect(kuralSection.getByText("பொருள்:")).toBeVisible();
  await expect(
    kuralSection.getByText(/ஒருவரின் வெளித் தோற்றத்தைக் கண்டு/)
  ).toBeVisible();
  await expect(kuralSection.getByText(/Meaning:/i)).toHaveCount(0);
  await expect(
    kuralSection.getByRole("link", { name: /Discover All Garments/i })
  ).toBeVisible();
  await expect(
    page.locator("footer").getByText("Every detail refined. Every style made meaningful.")
  ).toBeVisible();
  await expect(page.locator("footer").getByText("Designed in India")).toHaveCount(0);
  await expect(page.locator('a[href="/profile"]')).toHaveCount(0);

  // Footer WhatsApp & Instagram owner contact links
  const footerWhatsapp = page
    .locator("footer")
    .locator('a[href^="https://wa.me/917339550013"]');
  await expect(footerWhatsapp).toBeVisible();
  const footerInstagram = page
    .locator("footer")
    .locator(
      'a[href="https://www.instagram.com/theiterate.in?jplx=MXc2NGNydHltZWJxbA%3D%3D&utm_source=qr"]'
    );
  await expect(footerInstagram).toBeVisible();
  await expect(footerInstagram).toContainText("@theiterate.in");

  // 2 & 3. Browse & Search products with 15% OFF display
  await page.goto("/search?q=Supima");
  await expect(
    page.getByText("The Signature 260 GSM Supima Tee").first()
  ).toBeVisible();
  await expect(page.getByText("15% OFF").first()).toBeVisible();

  // 4. Wishlist -> Select Size & Add (QuickViewModal) alignment & simplified PIN locality check
  await page.goto("/product/the-signature-260-gsm-supima-tee");
  await page.getByRole("button", { name: "Add to wishlist" }).click();
  await page.goto("/wishlist");
  await page.getByRole("button", { name: /^Select Size$/i }).click();
  const qvDialog = page.getByRole("dialog", { name: /The Signature 260 GSM Supima Tee/i });
  await expect(qvDialog).toBeVisible();
  await expect(qvDialog.getByRole("link", { name: /View Full Product Details/i })).toBeVisible();

  await qvDialog.locator("#quick-view-pincode").fill("600001");
  await qvDialog.getByRole("button", { name: "Check Availability" }).click();
  await qvDialog.locator("#quick-view-pincode-locality").selectOption("Mannady (Chennai)");
  await expect(
    qvDialog.getByText("Delivery available in Mannady (Chennai), Tamil Nadu.")
  ).toBeVisible();
  // Ensure shipping amount, district, and free shipping text are NOT shown in QuickView delivery block
  await expect(qvDialog.getByText(/District:/i)).toHaveCount(0);
  await expect(qvDialog.getByText(/FREE shipping on orders above/i)).toHaveCount(0);
  await expect(qvDialog.getByText(/SHIPPING:\s*₹/i)).toHaveCount(0);
  await qvDialog.getByRole("button", { name: "Close quick view" }).click();

  // 5. Product page: Exact PIN locality checks (without shipping/district clutter)
  await page.goto("/product/the-alibaug-pure-linen-shirt");
  await expect(page.getByText("₹4,290").first()).toBeVisible();
  await expect(page.getByText("₹5,047").first()).toBeVisible();
  await expect(page.getByText("15% OFF").first()).toBeVisible();

  const addToBagBtn = page.getByRole("button", { name: "Add to Bag" });
  const pinInput = page.locator("#pdp-pincode");
  const checkPinBtn = page.getByRole("button", { name: "Check Availability" });
  await expect(addToBagBtn).toBeVisible();

  // Empty & unchecked PIN -> Add to Bag blocked
  await pinInput.fill("");
  await page
    .getByRole("button", { name: "Select colour Muted Sage" })
    .first()
    .click();
  await page.getByRole("button", { name: "M", exact: true }).click();
  await page.getByRole("button", { name: "Size Guide" }).click();
  const sizeGuideDialog = page.getByRole("dialog", { name: "Size Guide" });
  await expect(sizeGuideDialog).toBeVisible();
  await expect(sizeGuideDialog.getByText("Selected")).toBeVisible();
  await sizeGuideDialog.getByRole("tab", { name: "T-Shirt Guide", exact: true }).click();
  await expect(
    sizeGuideDialog.getByRole("heading", { name: "T-Shirt Measurement Guide", exact: true })
  ).toBeVisible();
  await expect(sizeGuideDialog.getByText("Follow arrows A–D")).toBeVisible();
  await expect(sizeGuideDialog.getByText("38–39\"").first()).toBeVisible();
  await sizeGuideDialog.getByRole("button", { name: "CM", exact: true }).click();
  await expect(sizeGuideDialog.getByText("97–99 cm").first()).toBeVisible();
  await expect(
    sizeGuideDialog.getByRole("img", { name: /Front-view T-shirt illustration/i })
  ).toBeVisible();

  await sizeGuideDialog.getByRole("tab", { name: "Shirt Guide", exact: true }).click();
  await expect(
    sizeGuideDialog.getByRole("heading", { name: "Shirt Measurement Guide", exact: true })
  ).toBeVisible();
  await expect(sizeGuideDialog.getByText("Follow arrows A–D")).toBeVisible();
  await expect(
    sizeGuideDialog.getByRole("img", { name: /Front-view shirt illustration/i })
  ).toBeVisible();

  await sizeGuideDialog.getByRole("tab", { name: "Pant Guide", exact: true }).click();
  await expect(
    sizeGuideDialog.getByRole("heading", { name: "Pant Measurement Guide", exact: true })
  ).toBeVisible();
  await expect(sizeGuideDialog.getByText("Follow arrows A–E")).toBeVisible();
  await expect(sizeGuideDialog.getByText("77.5 cm").first()).toBeVisible();
  await sizeGuideDialog.getByRole("button", { name: "Inches", exact: true }).click();
  await expect(sizeGuideDialog.getByText("30.5\"").first()).toBeVisible();
  await expect(
    sizeGuideDialog.getByRole("img", { name: /Front-view pant illustration/i })
  ).toBeVisible();
  await sizeGuideDialog.getByRole("button", { name: "Close size guide" }).click();
  await addToBagBtn.click();
  await expect(
    page.getByText("Please check your delivery PIN code before adding to cart.")
  ).toBeVisible();

  // Invalid PIN code -> Validation error & Add to Bag disabled
  await pinInput.fill("12345");
  await checkPinBtn.click();
  await expect(
    page.getByText("Please enter a valid 6-digit PIN code.")
  ).toBeVisible();
  await expect(addToBagBtn).toBeDisabled();

  // Other state PIN code (400001 Mumbai) -> disabled
  await pinInput.fill("400001");
  await checkPinBtn.click();
  await expect(
    page.getByText("Sorry! We currently deliver only within Tamil Nadu.")
  ).toBeVisible();
  await expect(addToBagBtn).toBeDisabled();

  // Perundurai PIN (638052) -> exact locality only
  await pinInput.fill("638052");
  await checkPinBtn.click();
  await expect(
    page.getByText("Delivery available in Perundurai, Tamil Nadu.")
  ).toBeVisible();
  await expect(page.getByText(/District:/i)).toHaveCount(0);
  await expect(addToBagBtn).toBeEnabled();

  // PIN 621218 -> multiple post offices -> select Melavalady
  await pinInput.fill("621218");
  await checkPinBtn.click();
  await page.locator("#pdp-pincode-locality").selectOption("Melavalady");
  await expect(
    page.getByText("Delivery available in Melavalady, Tamil Nadu.")
  ).toBeVisible();
  await expect(addToBagBtn).toBeEnabled();

  // Add 2 variants to cart (total subtotal = 4290 * 3 = 12,870 >= ₹2,499 -> 5% OFF -₹643.50 + FREE shipping -> ₹12,226.50)
  await addToBagBtn.click();
  await expect(page.getByText(/Shopping Bag \(1\)/)).toBeVisible();
  await page.getByRole("button", { name: "Close shopping bag" }).click();
  await page
    .getByRole("button", { name: "Select colour Warm Ivory" })
    .first()
    .click();
  await page.getByRole("button", { name: "L", exact: true }).click();
  await addToBagBtn.click();
  await expect(page.getByText(/Shopping Bag \(2\)/)).toBeVisible();

  // Navigate to Cart page
  await page.getByRole("link", { name: "View Bag" }).click();
  await expect(page).toHaveURL(/\/cart$/);

  await page.reload();
  await expect(page.getByText("Shopping Bag (2)")).toBeVisible();
  const cartAside = page.locator("#content aside");
  await expect(cartAside.locator("#cart-pincode")).toHaveCount(0);
  await expect(cartAside.getByText(/Free Shipping Status/i)).toHaveCount(0);
  await expect(
    cartAside.getByText(/FREE SHIPPING ON ORDERS ABOVE/i)
  ).toHaveCount(0);

  await page.getByRole("button", { name: "Increase quantity" }).first().click();
  await expect(page.getByText("Shopping Bag (3)")).toBeVisible();
  await expect(page.getByText("₹12,870").first()).toBeVisible();
  await expect(page.getByText("-₹643.50").first()).toBeVisible();
  await expect(
    page.locator("#content").getByText("FREE", { exact: true }).first()
  ).toBeVisible();
  await expect(page.getByText("₹12,226.50").first()).toBeVisible();

  // Direct checkout without verified PIN in sessionStorage is blocked
  const savedPinJson = await page.evaluate(() => {
    const val = window.sessionStorage.getItem("iterate_phase1_verified_pincode_v1");
    window.sessionStorage.removeItem("iterate_phase1_verified_pincode_v1");
    return val;
  });
  await page.goto("/checkout");
  await expect(
    page.getByRole("heading", { name: /Tamil Nadu PIN Verification Required/i })
  ).toBeVisible();
  await expect(page.getByRole("button", { name: /^Place Order$/i })).toHaveCount(0);

  // Restore verified PIN and proceed via /cart -> /checkout
  await page.evaluate((val) => {
    if (val) window.sessionStorage.setItem("iterate_phase1_verified_pincode_v1", val);
  }, savedPinJson);
  await page.goto("/cart");
  await page.getByRole("link", { name: "Proceed to Buy" }).click();
  await expect(page).toHaveURL(/\/checkout$/);

  await expect(page.locator("#checkout-pincode")).toHaveValue("621218");
  await expect(
    page
      .locator("#guest-checkout-form")
      .getByText("Delivery available in Melavalady, Tamil Nadu.")
  ).toBeVisible();
  await expect(page.locator("#guest-checkout-form").getByText(/District:/i)).toHaveCount(0);
  await expect(
    page.locator("#guest-checkout-form").getByText(/FREE shipping on orders above/i)
  ).toHaveCount(0);

  // Summary on checkout shows automatic 5% discount + FREE shipping (>= ₹1,999) + ₹12,226.50 payable
  await expect(page.getByText("₹12,870").first()).toBeVisible();
  await expect(page.getByText("-₹643.50").first()).toBeVisible();
  await expect(page.getByText("FREE", { exact: true }).first()).toBeVisible();
  await expect(page.getByText("₹12,226.50").first()).toBeVisible();

  // Fill valid synthetic Tamil Nadu customer details
  await page.getByLabel(/Full Name/i).fill("Test Guest Buyer");
  await page.getByLabel(/Street Address/i).fill("3/154 Muslim Street");
  await page.getByLabel(/Apartment \/ Building \/ Landmark/i).fill("Near Mosque");
  await page.getByLabel(/Town \/ City/i).fill("Tiruchirappalli");
  await page.getByLabel(/State/i).fill("Tamil Nadu");
  await page.getByLabel(/Phone Number/i).fill("9876543210");

  await page.evaluate(() => {
    (window as unknown as { __capturedWaUrl?: string }).__capturedWaUrl = "";
    window.open = ((url?: string | URL) => {
      (window as unknown as { __capturedWaUrl?: string }).__capturedWaUrl =
        String(url ?? "");
      return null;
    }) as typeof window.open;
  });

  // Confirm Order -> backend validation + PNG + WhatsApp handoff
  await page.getByRole("button", { name: /^Place Order$/i }).click();
  const confirmDialog = page.getByRole("dialog", { name: /Confirm Your Order/i });
  await expect(confirmDialog).toBeVisible();
  await confirmDialog.getByRole("button", { name: /^Confirm Order$/i }).click();

  await expect(
    page.getByText(/Complete Your Order on WhatsApp/i)
  ).toBeVisible();
  await expect(page.locator('img[alt^="Order summary image"]')).toHaveCount(0);
  await expect(page.getByText(/Free Shipping Status/i)).toHaveCount(0);
  await expect(page.getByText(/Edit Delivery Details/i)).toHaveCount(0);
  await expect(
    page.getByText(/blocked automatic popup opening/i)
  ).toHaveCount(0);

  const waLink = page.getByRole("link", { name: /^Open WhatsApp Chat$/i });
  const href = await waLink.getAttribute("href");
  expect(href).toContain("https://wa.me/917339550013?text=");

  const decoded = decodeURIComponent(href!.split("?text=")[1]);
  expect(decoded).toContain("THE ITERATE – NEW ORDER");
  expect(decoded).toContain("Customer Name: Test Guest Buyer");
  expect(decoded).toContain("Locality: Melavalady, Tamil Nadu");
  expect(decoded).toContain("Subtotal: ₹12,870");
  expect(decoded).toContain("Discount (5%): -₹643.50");
  expect(decoded).toContain("Shipping: FREE");
  expect(decoded).toContain("Total Amount: ₹12,226.50");
  expect(
    decoded.endsWith("Order Summary Image: Please find the attached order image.")
  ).toBe(true);

  const downloadBtn = page.getByRole("link", { name: /^Download Order Image$/i });
  const [download] = await Promise.all([
    page.waitForEvent("download"),
    downloadBtn.click(),
  ]);
  expect(download.suggestedFilename()).toMatch(/^THE-ITERATE-Order-ITR-.*\.png$/);

  await expect(
    page.getByText(
      "Thank you for choosing THE ITERATE! Our team will contact you shortly to verify your order details through a confirmation call. Kindly wait for our call before we proceed with your order. Thank you for your patience and support!"
    )
  ).toBeVisible();

  await page.getByRole("button", { name: /^Clear Bag$/i }).click();
  await expect(page.getByText("Your Cart is Empty")).toBeVisible();
  await expect(page.getByText(/Complete Your Order on WhatsApp/i)).toHaveCount(0);
  await expect(page.getByText(/Test Guest Buyer/i)).toHaveCount(0);

  const storageAfterClear = await page.evaluate(() => ({
    cart: window.localStorage.getItem("iterate_phase1_cart_v1"),
    pin: window.sessionStorage.getItem("iterate_phase1_verified_pincode_v1"),
  }));
  expect(JSON.parse(storageAfterClear.cart!)).toEqual([]);
  expect(storageAfterClear.pin).toBeNull();

  // Save a piece to Wishlist and start a fresh purchase — checkout must start completely clean
  await page.getByRole("link", { name: "Continue Shopping" }).click();
  await expect(page).toHaveURL(/\/shop$/);
  await page.goto("/product/the-signature-260-gsm-supima-tee");
  // Wishlist item from earlier remains intact independently after Clear Bag
  await expect(
    page.getByRole("button", { name: "Remove from wishlist", exact: true })
  ).toBeVisible();
  await page.getByRole("button", { name: "M", exact: true }).click();
  // Previous PIN must be cleared so Add to Bag prompts for fresh PIN check
  await page.getByRole("button", { name: "Add to Bag" }).click();
  await expect(
    page.getByText("Please check your delivery PIN code before adding to cart.")
  ).toBeVisible();

  await page.locator("#pdp-pincode").fill("600001");
  await page.getByRole("button", { name: "Check Availability" }).click();
  await expect(
    page.getByText("Delivery available in Chennai G.P.O., Tamil Nadu.")
  ).toBeVisible();
  await page.getByRole("button", { name: "Add to Bag" }).click();
  await page.getByRole("link", { name: "View Bag" }).click();
  await expect(page).toHaveURL(/\/cart$/);
  await page.locator("#content").getByRole("link", { name: "Proceed to Buy" }).click();
  await expect(page).toHaveURL(/\/checkout$/);

  // Previous customer details and previous order items must not appear
  await expect(page.getByLabel(/Full Name/i)).toHaveValue("");
  await expect(page.getByLabel(/Street Address/i)).toHaveValue("");
  await expect(page.getByLabel(/Town \/ City/i)).toHaveValue("");
  await expect(page.getByLabel(/Phone Number \(India\)/i)).toHaveValue("");
  await expect(page.locator("#checkout-pincode")).toHaveValue("600001");
  await expect(page.getByText("The Signature 260 GSM Supima Tee").first()).toBeVisible();
  await expect(page.getByText("The Alibaug Pure Linen Shirt")).toHaveCount(0);

  // Reopen in a fresh browser session preserving localStorage (wishlist + cart) only -> checkout starts fresh
  const persistedStorageState = await page.context().storageState();
  const reopenedContext = await page.context().browser()!.newContext({
    storageState: persistedStorageState,
  });
  const reopenedPage = await reopenedContext.newPage();
  await reopenedPage.goto("/wishlist");
  await expect(
    reopenedPage.getByText("The Signature 260 GSM Supima Tee").first()
  ).toBeVisible();
  await reopenedPage.goto("/cart");
  await expect(
    reopenedPage.getByText("The Signature 260 GSM Supima Tee").first()
  ).toBeVisible();
  await reopenedPage.goto("/checkout");
  await expect(
    reopenedPage.getByRole("heading", { name: /Tamil Nadu PIN Verification Required/i })
  ).toBeVisible();
  await expect(
    reopenedPage.getByRole("button", { name: /^Place Order$/i })
  ).toHaveCount(0);
  await reopenedContext.close();

  const overflow = await page.evaluate(
    () =>
      document.documentElement.scrollWidth >
      document.documentElement.clientWidth
  );
  expect(overflow).toBe(false);
  expect(consoleErrors).toEqual([]);
});
