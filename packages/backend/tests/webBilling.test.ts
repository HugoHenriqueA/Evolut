/// <reference types="vite/client" />
import { convexTest } from "convex-test";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { api, internal } from "../convex/_generated/api";
import schema from "../convex/schema";
import { webBillingSite } from "../convex/webBilling";

const modules = { ...import.meta.glob("../convex/*.ts"), ...import.meta.glob("../convex/_generated/*.js") };
const token = "a".repeat(32);

beforeEach(() => {
  vi.stubEnv("ASAAS_WEB_ENABLED", "true");
  vi.stubEnv("ASAAS_WEB_RECONCILIATION_VERIFIED", "true");
  vi.stubEnv("ASAAS_WEB_API_KEY", "test-key");
  vi.stubEnv("ASAAS_WEB_WEBHOOK_TOKEN", token);
  vi.stubEnv("ASAAS_WEB_SITE_URL", "https://evolutvida.fit");
  vi.stubEnv("AUTH_REQUIRE_VERIFIED_EMAIL", "true");
});
afterEach(() => vi.unstubAllEnvs());

describe("web billing", () => {
  it("requires explicit configuration and the approved site", () => {
    expect(webBillingSite()).toBe("https://evolutvida.fit");
    vi.stubEnv("ASAAS_WEB_SITE_URL", "https://evolutvida.fit.evil.example");
    expect(webBillingSite()).toBeNull();
    vi.stubEnv("ASAAS_WEB_SITE_URL", "https://evolutvida.fit");
    vi.stubEnv("ASAAS_WEB_ENABLED", "false");
    expect(webBillingSite()).toBeNull();
  });

  it("does not disclose finance data without an administrator session", async () => {
    const t = convexTest(schema, modules);
    vi.stubEnv("CONVERSION_ADMIN_EMAILS", "hugobatista744@gmail.com");
    expect(await t.query(api.webBilling.financeSummary, { start: 0, end: 86400000 })).toBeNull();
  });

  it("authenticates and validates the checkout webhook", async () => {
    const t = convexTest(schema, modules);
    const id = await t.run(ctx => ctx.db.insert("webBillingOrders", {
      userId: "test-user", status: "pending", createdAt: Date.now(), checkoutId: "checkout-test",
    }));
    const send = (auth: string, value: number) => t.fetch("/asaas/web-webhook", {
      method: "POST", headers: { "asaas-access-token": auth }, body: JSON.stringify({
        id: "event-1", event: "CHECKOUT_PAID", checkout: { id: "checkout-test", status: "PAID",
          items: [{ quantity: 1, value }] },
      }),
    });
    expect((await send("wrong", 14.9)).status).toBe(401);
    expect((await send(token, 1)).status).toBe(400);
    expect((await t.run(ctx => ctx.db.get(id)))?.status).toBe("pending");
    expect((await send(token, 14.9)).status).toBe(200);
    const paid = await t.run(ctx => ctx.db.get(id));
    expect(paid?.status).toBe("paid");
    expect((await send(token, 14.9)).status).toBe(200);
    expect((await t.run(ctx => ctx.db.get(id)))?.accessUntil).toBe(paid?.accessUntil);
  });

  it("does not reactivate a refunded order on a late checkout event", async () => {
    const t = convexTest(schema, modules);
    const id = await t.run(ctx => ctx.db.insert("webBillingOrders", {
      userId: "test-user", status: "pending", createdAt: Date.now(), checkoutId: "checkout-test",
    }));
    expect(await t.mutation(internal.webBilling.applyPayment, {
      reference: `evolut-web:${id}`, paymentId: "pay_test", netCents: 1400, revoked: true,
    })).toBe(true);
    await t.mutation(internal.webBilling.applyCheckout, { checkoutId: "checkout-test", event: "CHECKOUT_PAID" });
    expect((await t.run(ctx => ctx.db.get(id)))?.status).toBe("refunded");
  });
});
