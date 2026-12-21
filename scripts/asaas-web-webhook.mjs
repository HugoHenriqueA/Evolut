import { pathToFileURL } from "node:url";
import { provisionWebhook } from "./asaas-sandbox-webhook.mjs";

export const WEB_EVENTS = ["CHECKOUT_PAID", "CHECKOUT_CANCELED", "CHECKOUT_EXPIRED", "PAYMENT_RECEIVED",
  "PAYMENT_CONFIRMED", "PAYMENT_REFUNDED", "PAYMENT_PARTIALLY_REFUNDED", "PAYMENT_CHARGEBACK_REQUESTED"];

export function webConfig(env) {
  const key = env.ASAAS_WEB_API_KEY, token = env.ASAAS_WEB_WEBHOOK_TOKEN, email = env.ASAAS_WEBHOOK_NOTIFICATION_EMAIL;
  let url;
  try { url = new URL(env.ASAAS_WEB_WEBHOOK_URL); } catch { /* validated below */ }
  if (!key || !token || token.length < 32 || token.length > 255 || !email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ||
      !url || url.protocol !== "https:" || !/^[a-z0-9-]+\.convex\.site$/.test(url.hostname) ||
      url.pathname !== "/asaas/web-webhook" || url.search || url.hash || url.username || url.password)
    throw new Error("Configuração de produção incompleta ou inválida. Consulte docs/asaas-automacao.md.");
  return { key, token, email, url: url.href };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    console.log(await provisionWebhook(webConfig(process.env), {
      base: "https://api.asaas.com/v3", events: WEB_EVENTS, name: "Evolut Fit Web",
      apply: process.argv.includes("--apply-production"),
    }));
  } catch (error) {
    console.error(error instanceof Error ? error.message : "Falha na configuração.");
    process.exitCode = 1;
  }
}
