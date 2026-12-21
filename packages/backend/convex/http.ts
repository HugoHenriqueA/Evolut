import { httpRouter } from "convex/server";
import { authComponent, createAuth } from "./auth";
import { httpAction } from "./_generated/server";
import { internal } from "./_generated/api";
import { equalToken, validPaidCheckout } from "./billingRules";
import { webBillingSite } from "./webBilling";
import { LAUNCH_PRICE_CENTS } from "./billingRules";

const http = httpRouter();

authComponent.registerRoutes(http, createAuth);

http.route({
  path: "/asaas/web-webhook", method: "POST",
  handler: httpAction(async (ctx, request) => {
    if (!webBillingSite()) return new Response("Unavailable", { status: 503 });
    if (!equalToken(request.headers.get("asaas-access-token"), process.env.ASAAS_WEB_WEBHOOK_TOKEN))
      return new Response("Unauthorized", { status: 401 });
    if (Number(request.headers.get("content-length") ?? 0) > 131072) return new Response("Too large", { status: 413 });
    let payload: { id?: unknown; event?: unknown; checkout?: unknown; payment?: { id?: unknown } };
    try {
      const body = await request.text();
      if (body.length > 131072) return new Response("Too large", { status: 413 });
      payload = JSON.parse(body);
    } catch { return new Response("Invalid JSON", { status: 400 }); }
    if (!payload || typeof payload.id !== "string" || !payload.id || payload.id.length > 200)
      return new Response("Invalid event", { status: 400 });
    const event = payload.event;
    if (event === "CHECKOUT_PAID" || event === "CHECKOUT_CANCELED" || event === "CHECKOUT_EXPIRED") {
      const checkout = payload.checkout as { id?: unknown; externalReference?: unknown } | undefined;
      if (typeof checkout?.externalReference === "string" && !checkout.externalReference.startsWith("evolut-web:"))
        return new Response("Unrelated");
      if (typeof checkout?.id !== "string" || checkout.id.length > 100 ||
          (event === "CHECKOUT_PAID" && !validPaidCheckout(checkout))) return new Response("Invalid checkout", { status: 400 });
      const applied = await ctx.runMutation(internal.webBilling.applyCheckout, { checkoutId: checkout.id, event });
      return new Response(applied ? "OK" : "Retry", { status: applied ? 200 : 503 });
    }
    if (event !== "PAYMENT_RECEIVED" && event !== "PAYMENT_CONFIRMED" && event !== "PAYMENT_REFUNDED" &&
        event !== "PAYMENT_PARTIALLY_REFUNDED" && event !== "PAYMENT_CHARGEBACK_REQUESTED") return new Response("OK");
    const id = payload.payment?.id;
    if (typeof id !== "string" || !/^pay_[a-zA-Z0-9]+$/.test(id) || id.length > 100)
      return new Response("Invalid payment", { status: 400 });
    try {
      const response = await fetch(`https://api.asaas.com/v3/payments/${id}`, {
        headers: { access_token: process.env.ASAAS_WEB_API_KEY!, "User-Agent": "EvolutFit" }, signal: AbortSignal.timeout(10000),
      });
      if (!response.ok) throw new Error("Unavailable");
      const payment = await response.json() as { id?: string; externalReference?: string; value?: number; netValue?: number; status?: string };
      if (!payment.externalReference?.startsWith("evolut-web:")) return new Response("Unrelated");
      if (payment.id !== id || typeof payment.value !== "number" || Math.round(payment.value * 100) !== LAUNCH_PRICE_CENTS ||
          typeof payment.netValue !== "number" || !Number.isFinite(payment.netValue)) throw new Error("Invalid payment");
      const revoked = ["REFUNDED", "PARTIALLY_REFUNDED", "CHARGEBACK_REQUESTED", "CHARGEBACK_DISPUTE"].includes(payment.status ?? "");
      if (!revoked && !["RECEIVED", "CONFIRMED"].includes(payment.status ?? "")) throw new Error("Payment not settled");
      const applied = await ctx.runMutation(internal.webBilling.applyPayment, { reference: payment.externalReference,
        paymentId: id, netCents: Math.round(payment.netValue * 100), revoked });
      return new Response(applied ? "OK" : "Retry", { status: applied ? 200 : 503 });
    } catch { return new Response("Retry", { status: 503 }); }
  }),
});

http.route({
  path: "/asaas/sandbox-webhook",
  method: "POST",
  handler: httpAction(async (ctx, request) => {
    if (process.env.ASAAS_SANDBOX_ENABLED !== "true")
      return new Response("Unavailable", { status: 503 });
    if (
      !equalToken(
        request.headers.get("asaas-access-token"),
        process.env.ASAAS_SANDBOX_WEBHOOK_TOKEN,
      )
    )
      return new Response("Unauthorized", { status: 401 });
    const length = Number(request.headers.get("content-length") ?? 0);
    if (length > 131072) return new Response("Too large", { status: 413 });
    let body: string;
    try {
      body = await request.text();
    } catch {
      return new Response("Invalid body", { status: 400 });
    }
    if (body.length > 131072) return new Response("Too large", { status: 413 });
    let payload: { id?: unknown; event?: unknown; checkout?: { id?: unknown } };
    try {
      payload = JSON.parse(body);
    } catch {
      return new Response("Invalid JSON", { status: 400 });
    }
    if (
      !payload ||
      typeof payload !== "object" ||
      typeof payload.id !== "string" ||
      payload.id.length > 200
    )
      return new Response("Invalid event", { status: 400 });
    const event = payload.event;
    if (event !== "CHECKOUT_PAID" && event !== "CHECKOUT_CANCELED" && event !== "CHECKOUT_EXPIRED")
      return new Response("OK");
    const checkoutId = payload.checkout?.id;
    if (
      typeof checkoutId !== "string" ||
      checkoutId.length > 100 ||
      (event === "CHECKOUT_PAID" && !validPaidCheckout(payload.checkout))
    )
      return new Response("Invalid checkout", { status: 400 });
    await ctx.runMutation(internal.billing.applyEvent, { eventId: payload.id, event, checkoutId });
    return new Response("OK");
  }),
});

export default http;
