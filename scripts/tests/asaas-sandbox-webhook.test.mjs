import test from "node:test";
import assert from "node:assert/strict";
import { sandboxConfig, provisionSandboxWebhook } from "../asaas-sandbox-webhook.mjs";

const env = {
  ASAAS_SANDBOX_API_KEY: "test-key",
  ASAAS_SANDBOX_WEBHOOK_TOKEN: "a".repeat(32),
  ASAAS_WEBHOOK_NOTIFICATION_EMAIL: "test@example.com",
  ASAAS_SANDBOX_WEBHOOK_URL: "https://example.convex.site/asaas/sandbox-webhook",
};

test("only accepts the sandbox webhook endpoint", () => {
  assert.equal(sandboxConfig(env).url, env.ASAAS_SANDBOX_WEBHOOK_URL);
  assert.throws(() => sandboxConfig({ ...env, ASAAS_SANDBOX_WEBHOOK_URL: "https://example.convex.site/asaas/webhook" }));
  assert.throws(() => sandboxConfig({ ...env, ASAAS_SANDBOX_WEBHOOK_TOKEN: "short" }));
});

test("dry run never creates a webhook", async () => {
  const methods = [];
  const request = async (url, options) => {
    assert.ok(url.startsWith("https://api-sandbox.asaas.com/v3/"));
    methods.push(options.method ?? "GET");
    return Response.json({ data: [], hasMore: false });
  };
  await provisionSandboxWebhook(sandboxConfig(env), { request });
  assert.deepEqual(methods, ["GET"]);
});

test("apply creates once and leaves an existing webhook unchanged", async () => {
  const calls = [];
  const request = async (_url, options) => {
    calls.push(options.method ?? "GET");
    if (options.method === "POST") {
      const body = JSON.parse(options.body);
      assert.equal(body.authToken, env.ASAAS_SANDBOX_WEBHOOK_TOKEN);
      assert.ok(body.events.includes("CHECKOUT_PAID"));
      return Response.json({ id: "webhook" });
    }
    return Response.json({ data: calls.length > 2 ? [{ url: env.ASAAS_SANDBOX_WEBHOOK_URL,
      enabled: true, interrupted: false, events: ["CHECKOUT_PAID", "CHECKOUT_CANCELED", "CHECKOUT_EXPIRED"] }] : [], hasMore: false });
  };
  await provisionSandboxWebhook(sandboxConfig(env), { request, apply: true });
  await provisionSandboxWebhook(sandboxConfig(env), { request, apply: true });
  assert.deepEqual(calls, ["GET", "POST", "GET"]);
});
