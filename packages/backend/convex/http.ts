import { httpRouter } from "convex/server";
import { authComponent, createAuth } from "./auth";
import { httpAction } from "./_generated/server";
import { internal } from "./_generated/api";
import { equalToken, validPaidCheckout } from "./billingRules";

const http = httpRouter();

authComponent.registerRoutes(http, createAuth);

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
