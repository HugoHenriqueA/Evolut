import test from "node:test";
import assert from "node:assert/strict";
import { webConfig, WEB_EVENTS } from "../asaas-web-webhook.mjs";
import { provisionWebhook } from "../asaas-sandbox-webhook.mjs";

test("production configuration cannot target the sandbox route", () => {
  const env = { ASAAS_WEB_API_KEY: "test", ASAAS_WEB_WEBHOOK_TOKEN: "x".repeat(32),
    ASAAS_WEBHOOK_NOTIFICATION_EMAIL: "test@example.com", ASAAS_WEB_WEBHOOK_URL: "https://example.convex.site/asaas/web-webhook" };
  assert.equal(webConfig(env).url, env.ASAAS_WEB_WEBHOOK_URL);
  assert.throws(() => webConfig({ ...env, ASAAS_WEB_WEBHOOK_URL: "https://example.convex.site/asaas/sandbox-webhook" }));
});

test("production dry run never posts", async () => {
  const calls = [];
  const request = async (url, options) => {
    assert.ok(url.startsWith("https://api.asaas.com/v3/"));
    calls.push(options.method ?? "GET");
    return Response.json({ data: [], hasMore: false });
  };
  await provisionWebhook({ key: "test", token: "x".repeat(32), email: "test@example.com",
    url: "https://example.convex.site/asaas/web-webhook" }, { request, base: "https://api.asaas.com/v3",
    events: WEB_EVENTS, name: "test" });
  assert.deepEqual(calls, ["GET"]);
});
