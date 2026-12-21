import { pathToFileURL } from "node:url";

const EVENTS = ["CHECKOUT_PAID", "CHECKOUT_CANCELED", "CHECKOUT_EXPIRED"];
const BASE = "https://api-sandbox.asaas.com/v3";

export function sandboxConfig(env) {
  const key = env.ASAAS_SANDBOX_API_KEY;
  const token = env.ASAAS_SANDBOX_WEBHOOK_TOKEN;
  const email = env.ASAAS_WEBHOOK_NOTIFICATION_EMAIL;
  let url;
  try { url = new URL(env.ASAAS_SANDBOX_WEBHOOK_URL); } catch { /* validated below */ }
  if (!key || !token || token.length < 32 || token.length > 255 ||
      !email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || !url ||
      url.protocol !== "https:" || !/^[a-z0-9-]+\.convex\.site$/.test(url.hostname) ||
      url.pathname !== "/asaas/sandbox-webhook" || url.search || url.hash || url.username || url.password) {
    throw new Error("Configuração sandbox incompleta ou inválida. Consulte docs/asaas-automacao.md.");
  }
  return { key, token, email, url: url.href };
}

export async function provisionSandboxWebhook(config, { apply = false, request = fetch } = {}) {
  return provisionWebhook(config, { apply, request, base: BASE, events: EVENTS, name: "Evolut Fit Sandbox" });
}

export async function provisionWebhook(config, { apply = false, request = fetch, base, events, name }) {
  const headers = { access_token: config.key, "Content-Type": "application/json", "User-Agent": "EvolutFit" };
  const call = async (path, options = {}) => {
    const response = await request(base + path, { ...options, headers, signal: AbortSignal.timeout(15000) });
    if (!response.ok) throw new Error(`Asaas sandbox respondeu HTTP ${response.status}.`);
    return response.json();
  };
  const matches = [];
  let offset = 0;
  while (true) {
    const page = await call(`/webhooks?limit=100&offset=${offset}`);
    if (!Array.isArray(page.data)) throw new Error("Resposta de webhooks inválida.");
    matches.push(...page.data.filter(row => row.url === config.url));
    if (!page.hasMore) break;
    offset += page.data.length;
    if (!page.data.length || offset >= 1000) throw new Error("Listagem incompleta. Revise manualmente.");
  }
  if (matches.length > 1) throw new Error("Há webhooks duplicados para esta URL. Revise manualmente.");
  if (matches.length === 1) {
    const existing = matches[0];
    if (!existing.enabled || existing.interrupted || !Array.isArray(existing.events) ||
        !events.every(event => existing.events.includes(event))) {
      throw new Error("Webhook existente requer revisão manual de eventos e estado.");
    }
    return "Webhook existente. Confirme separadamente que o token coincide no Convex.";
  }
  if (!apply) return "Webhook ausente. Nenhuma alteração feita.";
  await call("/webhooks", { method: "POST", body: JSON.stringify({
    name, url: config.url, email: config.email,
    authToken: config.token, enabled: true, interrupted: false,
    events, sendType: "SEQUENTIALLY", apiVersion: 3,
  }) });
  return "Webhook sandbox criado.";
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    console.log(await provisionSandboxWebhook(sandboxConfig(process.env), { apply: process.argv.includes("--apply") }));
  } catch (error) {
    console.error(error instanceof Error ? error.message : "Falha na configuração sandbox.");
    process.exitCode = 1;
  }
}
