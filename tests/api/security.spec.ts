import { expect, test } from "@playwright/test";
import { redactSensitiveFields } from "../../src/lib/server/security-log";

test("origin rejection protects state-changing API routes", async ({
  request,
}) => {
  const response = await request.post("/api/shipping/serviceability", {
    headers: { Origin: "https://evil.example" },
    data: {
      deliveryPincode: "400001",
      cod: true,
    },
  });

  expect(response.status()).toBe(403);
  expect((await response.json()).code).toBe("ORIGIN_REJECTED");
});

test("private admin routes enforce authentication and legacy admin paths return 404", async ({
  request,
}) => {
  const adminPage = await request.get("/admin");
  expect(adminPage.status()).toBe(200);

  const adminLogin = await request.get("/admin/login");
  expect(adminLogin.status()).toBe(404);

  const adminDashboard = await request.get("/api/admin/dashboard");
  expect(adminDashboard.status()).toBe(404);

  const adminProducts = await request.get("/api/admin/products");
  expect(adminProducts.status()).toBe(401);
});

test("structured log redaction removes sensitive fields", () => {
  const safe = redactSensitiveFields({
    requestId: "req-123",
    password: "do-not-log",
    sessionToken: "do-not-log",
    nested: { secret: "do-not-log", action: "catalog.query" },
  }) as Record<string, unknown>;

  expect(safe.password).toBe("[REDACTED]");
  expect(safe.sessionToken).toBe("[REDACTED]");
  expect((safe.nested as Record<string, unknown>).secret).toBe("[REDACTED]");
  expect(safe.requestId).toBe("req-123");
});
