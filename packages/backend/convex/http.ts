import { httpRouter } from "convex/server";
import { authComponent, createAuth } from "./auth";
import { httpAction } from "./_generated/server";
import { internal } from "./_generated/api";
import { receive as receiveAsaasBusiness } from "./asaasBusiness";
import { matchesSecret } from "./businessRules";

const http = httpRouter();

authComponent.registerRoutes(http, createAuth);

http.route({
  path: "/business/asaas",
  method: "POST",
  handler: httpAction(receiveAsaasBusiness),
});

http.route({
  path: "/business/summary",
  method: "GET",
  handler: httpAction(async (ctx, request) => {
    const expected = process.env.MUSE_READ_TOKEN;
    const supplied = request.headers.get("authorization")?.replace(/^Bearer /, "") ?? "";
    if (!request.headers.get("authorization")?.startsWith("Bearer ") || !matchesSecret(supplied, expected)) {
      return new Response("Unauthorized", { status: 401 });
    }
    const summary = await ctx.runQuery(internal.business.museSummary, {});
    const product = await ctx.runQuery(internal.business.museProductSummary, {});
    return Response.json({ ...summary, product }, { headers: { "Cache-Control": "no-store" } });
  }),
});

export default http;
