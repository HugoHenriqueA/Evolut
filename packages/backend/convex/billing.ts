import { ConvexError, v } from "convex/values";
import { internal } from "./_generated/api";
import type { Id } from "./_generated/dataModel";
import {
  action,
  internalMutation,
  query,
  type MutationCtx,
  type QueryCtx,
} from "./_generated/server";
import { getAppUser } from "./auth";
import { addCalendarMonths, LAUNCH_MONTHS, LAUNCH_PRICE_CENTS, safeAsaasUrl } from "./billingRules";
import { requireWebPlus } from "./webBilling";

function sandboxSite() {
  if (
    process.env.ASAAS_SANDBOX_ENABLED !== "true" ||
    !process.env.ASAAS_SANDBOX_API_KEY ||
    (process.env.ASAAS_SANDBOX_WEBHOOK_TOKEN?.length ?? 0) < 32
  )
    return null;
  try {
    const url = new URL(process.env.BILLING_SANDBOX_SITE_URL ?? "");
    if (url.protocol !== "https:" || !url.hostname.endsWith(".vercel.app")) return null;
    return url.origin;
  } catch {
    return null;
  }
}

async function activeUntil(ctx: QueryCtx | MutationCtx, userId: string) {
  const orders = await ctx.db
    .query("billingOrders")
    .withIndex("by_user_status", (q) => q.eq("userId", userId).eq("status", "paid"))
    .order("desc")
    .take(50);
  return orders.reduce<number | null>(
    (latest, order) =>
      order.accessUntil && order.accessUntil > Date.now()
        ? Math.max(latest ?? 0, order.accessUntil)
        : latest,
    null,
  );
}

export async function requireSandboxPlus(ctx: QueryCtx | MutationCtx, userId: string) {
  await requireWebPlus(ctx, userId);
  if (sandboxSite() && !(await activeUntil(ctx, userId))) throw new ConvexError("PLUS_REQUIRED");
}

export const getStatus = query({
  args: {},
  returns: v.object({
    enabled: v.boolean(),
    signedIn: v.boolean(),
    accessUntil: v.union(v.number(), v.null()),
  }),
  handler: async (ctx) => {
    const enabled = Boolean(sandboxSite());
    const user = await getAppUser(ctx);
    return {
      enabled,
      signedIn: Boolean(user),
      accessUntil: enabled && user ? await activeUntil(ctx, String(user._id)) : null,
    };
  },
});

export const reserve = internalMutation({
  args: {},
  returns: v.object({ orderId: v.id("billingOrders"), url: v.union(v.string(), v.null()) }),
  handler: async (ctx) => {
    if (!sandboxSite()) throw new ConvexError("SANDBOX_UNAVAILABLE");
    const user = await getAppUser(ctx);
    if (!user) throw new ConvexError("UNAUTHENTICATED");
    const userId = String(user._id);
    if (await activeUntil(ctx, userId)) throw new ConvexError("PLAN_ALREADY_ACTIVE");
    const pending = await ctx.db
      .query("billingOrders")
      .withIndex("by_user_status", (q) => q.eq("userId", userId).eq("status", "pending"))
      .order("desc")
      .first();
    if (pending?.checkoutUrl && (pending.checkoutExpiresAt ?? 0) > Date.now())
      return { orderId: pending._id, url: pending.checkoutUrl };
    const creating = await ctx.db
      .query("billingOrders")
      .withIndex("by_user_status", (q) => q.eq("userId", userId).eq("status", "creating"))
      .order("desc")
      .first();
    if (creating && Date.now() - creating.createdAt < 120_000)
      throw new ConvexError("CHECKOUT_CREATING");
    const orderId = await ctx.db.insert("billingOrders", {
      userId,
      plan: "launch_plus",
      status: "creating",
      createdAt: Date.now(),
    });
    return { orderId, url: null };
  },
});

export const attachCheckout = internalMutation({
  args: {
    orderId: v.id("billingOrders"),
    checkoutId: v.string(),
    url: v.string(),
    expiresAt: v.number(),
  },
  returns: v.null(),
  handler: async (ctx, { orderId, checkoutId, url, expiresAt }) => {
    const order = await ctx.db.get(orderId);
    if (!order || order.status !== "creating" || !safeAsaasUrl(url))
      throw new ConvexError("INVALID_CHECKOUT");
    await ctx.db.patch(orderId, {
      status: "pending",
      checkoutId,
      checkoutUrl: url,
      checkoutExpiresAt: expiresAt,
    });
    return null;
  },
});

export const failCheckout = internalMutation({
  args: { orderId: v.id("billingOrders") },
  returns: v.null(),
  handler: async (ctx, { orderId }) => {
    const order = await ctx.db.get(orderId);
    if (order?.status === "creating") await ctx.db.patch(orderId, { status: "failed" });
    return null;
  },
});

export const createLaunchCheckout = action({
  args: {},
  returns: v.object({ url: v.string() }),
  handler: async (ctx): Promise<{ url: string }> => {
    const site = sandboxSite();
    if (!site) throw new ConvexError("SANDBOX_UNAVAILABLE");
    const order: { orderId: Id<"billingOrders">; url: string | null } = await ctx.runMutation(
      internal.billing.reserve,
      {},
    );
    if (order.url) return { url: order.url };
    try {
      const response = await fetch("https://api-sandbox.asaas.com/v3/checkouts", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "User-Agent": "EvolutFit",
          access_token: process.env.ASAAS_SANDBOX_API_KEY!,
        },
        body: JSON.stringify({
          billingTypes: ["PIX", "CREDIT_CARD"],
          chargeTypes: ["DETACHED"],
          minutesToExpire: 60,
          externalReference: String(order.orderId),
          callback: {
            successUrl: `${site}/planos?pagamento=retorno`,
            cancelUrl: `${site}/planos?pagamento=cancelado`,
            expiredUrl: `${site}/planos?pagamento=expirado`,
          },
          items: [
            {
              name: "Evolut Fit Plus — 3 meses (teste)",
              quantity: 1,
              value: LAUNCH_PRICE_CENTS / 100,
            },
          ],
        }),
      });
      if (!response.ok) throw new Error("Asaas checkout failed");
      const result = (await response.json()) as { id?: unknown };
      const url = `https://sandbox.asaas.com/checkoutSession/show?id=${typeof result.id === "string" ? result.id : ""}`;
      if (typeof result.id !== "string" || !safeAsaasUrl(url))
        throw new Error("Invalid checkout response");
      await ctx.runMutation(internal.billing.attachCheckout, {
        orderId: order.orderId,
        checkoutId: result.id,
        url,
        expiresAt: Date.now() + 60 * 60 * 1000,
      });
      return { url };
    } catch {
      await ctx.runMutation(internal.billing.failCheckout, { orderId: order.orderId });
      throw new ConvexError("CHECKOUT_UNAVAILABLE");
    }
  },
});

export const applyEvent = internalMutation({
  args: {
    eventId: v.string(),
    event: v.union(
      v.literal("CHECKOUT_PAID"),
      v.literal("CHECKOUT_CANCELED"),
      v.literal("CHECKOUT_EXPIRED"),
    ),
    checkoutId: v.string(),
  },
  returns: v.boolean(),
  handler: async (ctx, { eventId, event, checkoutId }) => {
    if (!sandboxSite()) return false;
    const order = await ctx.db
      .query("billingOrders")
      .withIndex("by_checkout", (q) => q.eq("checkoutId", checkoutId))
      .unique();
    if (!order || order.paidAt !== undefined || order.lastEventId === eventId) return false;
    if (event === "CHECKOUT_PAID") {
      const now = Date.now();
      const accessUntil = addCalendarMonths(now, LAUNCH_MONTHS);
      await ctx.db.patch(order._id, {
        status: "paid",
        paidAt: now,
        accessUntil,
        lastEventId: eventId,
      });
      await ctx.scheduler.runAt(accessUntil, internal.billing.expireAccess, { orderId: order._id });
    } else {
      await ctx.db.patch(order._id, {
        status: event === "CHECKOUT_CANCELED" ? "canceled" : "expired",
        lastEventId: eventId,
      });
    }
    return true;
  },
});

export const expireAccess = internalMutation({
  args: { orderId: v.id("billingOrders") },
  returns: v.null(),
  handler: async (ctx, { orderId }) => {
    const order = await ctx.db.get(orderId);
    if (order?.status === "paid" && order.accessUntil && order.accessUntil <= Date.now()) {
      await ctx.db.patch(orderId, { status: "expired" });
    }
    return null;
  },
});
