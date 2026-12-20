/// <reference types="vite/client" />
import { convexTest } from "convex-test";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { internal } from "../convex/_generated/api";
import schema from "../convex/schema";
import {
  addCalendarMonths,
  equalToken,
  safeAsaasUrl,
  validPaidCheckout,
} from "../convex/billingRules";

const modules = {
  ...import.meta.glob("../convex/*.ts"),
  ...import.meta.glob("../convex/_generated/*.js"),
};
const token = "a".repeat(32);

beforeEach(() => {
  vi.useFakeTimers();
  vi.stubEnv("ASAAS_SANDBOX_ENABLED", "true");
  vi.stubEnv("ASAAS_SANDBOX_API_KEY", "sandbox-test-only");
  vi.stubEnv("ASAAS_SANDBOX_WEBHOOK_TOKEN", token);
  vi.stubEnv("BILLING_SANDBOX_SITE_URL", "https://example.vercel.app");
  vi.stubEnv("SITE_URL", "https://example.convex.site");
});
afterEach(() => {
  vi.clearAllTimers();
  vi.useRealTimers();
  vi.unstubAllEnvs();
});

describe("billing rules", () => {
  it("adds calendar months and clamps month end", () => {
    expect(new Date(addCalendarMonths(Date.parse("2025-01-31T12:00:00Z"), 1)).toISOString()).toBe(
      "2025-02-28T12:00:00.000Z",
    );
    expect(new Date(addCalendarMonths(Date.parse("2024-01-31T12:00:00Z"), 1)).toISOString()).toBe(
      "2024-02-29T12:00:00.000Z",
    );
  });
  it("rejects unsafe links, tokens and wrong amounts", () => {
    expect(
      safeAsaasUrl(
        "https://sandbox.asaas.com/checkoutSession/show?id=11111111-1111-1111-1111-111111111111",
      ),
    ).toBe(true);
    expect(
      safeAsaasUrl(
        "https://asaas.com/checkoutSession/show?id=11111111-1111-1111-1111-111111111111",
      ),
    ).toBe(false);
    expect(safeAsaasUrl("https://sandbox.asaas.com.evil.test/")).toBe(false);
    expect(equalToken(token, token)).toBe(true);
    expect(equalToken("b".repeat(32), token)).toBe(false);
    expect(validPaidCheckout({ status: "PAID", items: [{ quantity: 1, value: 14.9 }] })).toBe(true);
    expect(validPaidCheckout({ status: "PAID", items: [{ quantity: 1, value: 0.01 }] })).toBe(
      false,
    );
    expect(validPaidCheckout({ status: "ACTIVE", items: [{ quantity: 1, value: 14.9 }] })).toBe(
      false,
    );
  });
});

describe("checkout events", () => {
  it("validates webhook authentication and amount before activating", async () => {
    const t = convexTest(schema, modules);
    const id = await t.run((ctx) =>
      ctx.db.insert("billingOrders", {
        userId: "test-user",
        plan: "launch_plus",
        status: "pending",
        createdAt: Date.now(),
        checkoutId: "checkout-test",
      }),
    );
    const payload = {
      id: "event-1",
      event: "CHECKOUT_PAID",
      checkout: {
        id: "checkout-test",
        status: "PAID",
        items: [{ quantity: 1, value: 14.9 }],
      },
    };
    const send = (auth: string, value: number) =>
      t.fetch("/asaas/sandbox-webhook", {
        method: "POST",
        headers: { "asaas-access-token": auth, "content-type": "application/json" },
        body: JSON.stringify({
          ...payload,
          checkout: { ...payload.checkout, items: [{ quantity: 1, value }] },
        }),
      });
    expect((await send("wrong", 14.9)).status).toBe(401);
    expect((await send(token, 0.01)).status).toBe(400);
    expect((await t.run((ctx) => ctx.db.get(id)))?.status).toBe("pending");
    expect((await send(token, 14.9)).status).toBe(200);
    expect((await t.run((ctx) => ctx.db.get(id)))?.status).toBe("paid");
  });
  it("activates once and ignores duplicate or later cancellation events", async () => {
    const t = convexTest(schema, modules);
    const id = await t.run((ctx) =>
      ctx.db.insert("billingOrders", {
        userId: "test-user",
        plan: "launch_plus",
        status: "pending",
        createdAt: Date.now(),
        checkoutId: "checkout-test",
      }),
    );
    const args = {
      eventId: "event-1",
      event: "CHECKOUT_PAID" as const,
      checkoutId: "checkout-test",
    };
    expect(await t.mutation(internal.billing.applyEvent, args)).toBe(true);
    const first = await t.run((ctx) => ctx.db.get(id));
    expect(first?.status).toBe("paid");
    expect(first?.accessUntil).toBe(addCalendarMonths(first!.paidAt!, 3));
    expect(await t.mutation(internal.billing.applyEvent, args)).toBe(false);
    expect(
      await t.mutation(internal.billing.applyEvent, {
        ...args,
        eventId: "event-2",
        event: "CHECKOUT_CANCELED",
      }),
    ).toBe(false);
    expect((await t.run((ctx) => ctx.db.get(id)))?.accessUntil).toBe(first?.accessUntil);
  });
  it("ignores unknown checkouts and refuses updates when sandbox is disabled", async () => {
    const t = convexTest(schema, modules);
    const args = { eventId: "event-1", event: "CHECKOUT_PAID" as const, checkoutId: "unknown" };
    expect(await t.mutation(internal.billing.applyEvent, args)).toBe(false);
    vi.stubEnv("ASAAS_SANDBOX_ENABLED", "false");
    expect(await t.mutation(internal.billing.applyEvent, args)).toBe(false);
  });
});
