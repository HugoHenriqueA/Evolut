import { ConvexError, v } from "convex/values";
import { internal } from "./_generated/api";
import type { Id } from "./_generated/dataModel";
import { action, internalMutation, query, type MutationCtx, type QueryCtx } from "./_generated/server";
import { getAppUser } from "./auth";
import { addCalendarMonths, LAUNCH_MONTHS, LAUNCH_PRICE_CENTS } from "./billingRules";

export function webBillingSite() {
  if (process.env.ASAAS_WEB_ENABLED !== "true" || process.env.ASAAS_WEB_RECONCILIATION_VERIFIED !== "true" || !process.env.ASAAS_WEB_API_KEY ||
      (process.env.ASAAS_WEB_WEBHOOK_TOKEN?.length ?? 0) < 32 ||
      process.env.AUTH_REQUIRE_VERIFIED_EMAIL !== "true") return null;
  try {
    const site = new URL(process.env.ASAAS_WEB_SITE_URL ?? "");
    return site.origin === "https://evolutvida.fit" && site.pathname === "/" && !site.search &&
      !site.hash && !site.username && !site.password ? site.origin : null;
  } catch { return null; }
}

async function activeUntil(ctx: QueryCtx | MutationCtx, userId: string) {
  const orders = await ctx.db.query("webBillingOrders")
    .withIndex("by_user_status", q => q.eq("userId", userId).eq("status", "paid"))
    .order("desc").take(50);
  return orders.reduce<number | null>((latest, order) => order.accessUntil && order.accessUntil > Date.now()
    ? Math.max(latest ?? 0, order.accessUntil) : latest, null);
}

export async function requireWebPlus(ctx: QueryCtx | MutationCtx, userId: string) {
  if (webBillingSite() && !(await activeUntil(ctx, userId))) throw new ConvexError("PLUS_REQUIRED");
}

export const status = query({
  args: {},
  returns: v.object({ enabled: v.boolean(), signedIn: v.boolean(), accessUntil: v.union(v.number(), v.null()) }),
  handler: async ctx => {
    const enabled = Boolean(webBillingSite());
    const user = await getAppUser(ctx);
    return { enabled, signedIn: Boolean(user?.emailVerified),
      accessUntil: enabled && user?.emailVerified ? await activeUntil(ctx, String(user._id)) : null };
  },
});

export const financeSummary = query({
  args: { start: v.number(), end: v.number() },
  returns: v.union(v.null(), v.object({ enabled: v.boolean(), orders: v.number(), grossCents: v.number(),
    netCents: v.union(v.number(), v.null()), revoked: v.number(), truncated: v.boolean() })),
  handler: async (ctx, { start, end }) => {
    const user = await getAppUser(ctx);
    const admins = (process.env.CONVERSION_ADMIN_EMAILS ?? "").split(",").map(s => s.trim().toLowerCase()).filter(Boolean);
    if (!user?.emailVerified || !admins.includes(user.email.trim().toLowerCase())) return null;
    if (!Number.isFinite(start) || !Number.isFinite(end) || end <= start || end - start > 32 * 86400000)
      throw new ConvexError("INVALID_PERIOD");
    const rows = await ctx.db.query("webBillingOrders").withIndex("by_paid_at", q => q.gte("paidAt", start).lt("paidAt", end)).take(1001);
    const truncated = rows.length > 1000;
    const entries = rows.slice(0, 1000);
    const revoked = entries.filter(row => row.status === "refunded").length;
    const netKnown = !truncated && !revoked && entries.every(row => row.netCents !== undefined);
    return { enabled: Boolean(webBillingSite()), orders: entries.length, grossCents: entries.reduce((sum, row) => sum + (row.grossCents ?? 0), 0),
      netCents: netKnown ? entries.reduce((sum, row) => sum + (row.netCents ?? 0), 0) : null, revoked, truncated };
  },
});

export const reserve = internalMutation({
  args: {}, returns: v.object({ id: v.id("webBillingOrders"), url: v.union(v.string(), v.null()) }),
  handler: async ctx => {
    if (!webBillingSite()) throw new ConvexError("BILLING_DISABLED");
    const user = await getAppUser(ctx);
    if (!user?.emailVerified) throw new ConvexError("VERIFIED_ACCOUNT_REQUIRED");
    const userId = String(user._id);
    if (await activeUntil(ctx, userId)) throw new ConvexError("PLAN_ALREADY_ACTIVE");
    for (const status of ["pending", "creating"] as const) {
      const order = await ctx.db.query("webBillingOrders")
        .withIndex("by_user_status", q => q.eq("userId", userId).eq("status", status)).order("desc").first();
      if (order && (order.checkoutExpiresAt ?? order.createdAt + 3600000) > Date.now()) {
        if (order.checkoutUrl) return { id: order._id, url: order.checkoutUrl };
        throw new ConvexError("CHECKOUT_CREATING");
      }
    }
    const id = await ctx.db.insert("webBillingOrders", { userId, status: "creating", createdAt: Date.now() });
    return { id, url: null };
  },
});

export const attach = internalMutation({
  args: { id: v.id("webBillingOrders"), checkoutId: v.string(), url: v.string() }, returns: v.null(),
  handler: async (ctx, { id, checkoutId, url }) => {
    const order = await ctx.db.get(id);
    if (!order || order.status !== "creating" || !/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i.test(checkoutId) ||
      url !== `https://asaas.com/checkoutSession/show?id=${checkoutId}`) throw new ConvexError("INVALID_CHECKOUT");
    await ctx.db.patch(id, { status: "pending", checkoutId, checkoutUrl: url, checkoutExpiresAt: Date.now() + 3600000 });
    return null;
  },
});

export const fail = internalMutation({
  args: { id: v.id("webBillingOrders") }, returns: v.null(),
  handler: async (ctx, { id }) => {
    const order = await ctx.db.get(id);
    if (order?.status === "creating") await ctx.db.patch(id, { status: "failed" });
    return null;
  },
});

export const checkout = action({
  args: {}, returns: v.object({ url: v.string() }),
  handler: async (ctx): Promise<{ url: string }> => {
    const site = webBillingSite();
    if (!site) throw new ConvexError("BILLING_DISABLED");
    const order: { id: Id<"webBillingOrders">; url: string | null } = await ctx.runMutation(internal.webBilling.reserve, {});
    if (order.url) return { url: order.url };
    try {
      const response = await fetch("https://api.asaas.com/v3/checkouts", {
        method: "POST", headers: { access_token: process.env.ASAAS_WEB_API_KEY!,
          "Content-Type": "application/json", "User-Agent": "EvolutFit" },
        signal: AbortSignal.timeout(15000),
        body: JSON.stringify({ billingTypes: ["PIX", "CREDIT_CARD"], chargeTypes: ["DETACHED"],
          minutesToExpire: 60, externalReference: `evolut-web:${order.id}`,
          callback: { successUrl: `${site}/planos?pagamento=retorno`, cancelUrl: `${site}/planos?pagamento=cancelado`,
            expiredUrl: `${site}/planos?pagamento=expirado` },
          items: [{ name: "Evolut Fit Plus — 3 meses", quantity: 1, value: LAUNCH_PRICE_CENTS / 100 }] }),
      });
      if (!response.ok) throw new Error("Asaas unavailable");
      const result = await response.json() as { id?: unknown };
      if (typeof result.id !== "string" || !/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i.test(result.id))
        throw new Error("Invalid checkout");
      const url = `https://asaas.com/checkoutSession/show?id=${result.id}`;
      await ctx.runMutation(internal.webBilling.attach, { id: order.id, checkoutId: result.id, url });
      return { url };
    } catch {
      // A timeout may have created a checkout. Keep the reservation to avoid immediate duplicates.
      throw new ConvexError("CHECKOUT_REQUIRES_RECONCILIATION");
    }
  },
});

export const applyCheckout = internalMutation({
  args: { checkoutId: v.string(), event: v.union(v.literal("CHECKOUT_PAID"),
    v.literal("CHECKOUT_CANCELED"), v.literal("CHECKOUT_EXPIRED")) }, returns: v.boolean(),
  handler: async (ctx, { checkoutId, event }) => {
    if (!webBillingSite()) return false;
    const order = await ctx.db.query("webBillingOrders").withIndex("by_checkout", q => q.eq("checkoutId", checkoutId)).unique();
    if (!order) return false;
    if (order.status === "refunded") return true;
    if (order.paidAt !== undefined) return true;
    if (event === "CHECKOUT_PAID") {
      const now = Date.now();
      await ctx.db.patch(order._id, { status: "paid", paidAt: now, accessUntil: addCalendarMonths(now, LAUNCH_MONTHS),
        grossCents: LAUNCH_PRICE_CENTS });
    } else await ctx.db.patch(order._id, { status: event === "CHECKOUT_CANCELED" ? "canceled" : "expired" });
    return true;
  },
});

export const applyPayment = internalMutation({
  args: { reference: v.string(), paymentId: v.string(), netCents: v.number(), revoked: v.boolean() }, returns: v.boolean(),
  handler: async (ctx, { reference, paymentId, netCents, revoked }) => {
    if (!webBillingSite() || !reference.startsWith("evolut-web:")) return false;
    const id = ctx.db.normalizeId("webBillingOrders", reference.slice("evolut-web:".length));
    if (!id || !Number.isSafeInteger(netCents) || netCents < 0 || netCents > LAUNCH_PRICE_CENTS) return false;
    const order = await ctx.db.get(id);
    if (!order || (order.paymentId && order.paymentId !== paymentId)) return false;
    const other = await ctx.db.query("webBillingOrders").withIndex("by_payment", q => q.eq("paymentId", paymentId)).unique();
    if (other && other._id !== id) return false;
    await ctx.db.patch(id, { paymentId, netCents, ...(revoked ? { status: "refunded" as const } : {}) });
    return true;
  },
});
