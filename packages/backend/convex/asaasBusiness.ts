import { v } from "convex/values";
import { internalMutation } from "./_generated/server";
import { internal } from "./_generated/api";
import type { ActionCtx } from "./_generated/server";
import { matchesSecret, moneyToCents as cents, projectFromReference } from "./businessRules";

function today() {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Sao_Paulo", year: "numeric", month: "2-digit", day: "2-digit",
  }).formatToParts(new Date());
  return ["year", "month", "day"].map(type => parts.find(p => p.type === type)!.value).join("-");
}

export const record = internalMutation({
  args: {
    paymentId: v.string(), projectKey: v.string(), grossCents: v.number(),
    feeCents: v.number(), refundedCents: v.number(), day: v.string(),
  },
  returns: v.null(),
  handler: async (ctx, input) => {
    const { paymentId, projectKey, grossCents, feeCents, refundedCents, day } = input;
    if (!/^pay_[a-zA-Z0-9]+$/.test(paymentId) || !/^\d{4}-\d{2}-\d{2}$/.test(day) ||
      ![grossCents, feeCents, refundedCents].every(Number.isSafeInteger) ||
      grossCents <= 0 || feeCents < 0 || feeCents > grossCents || refundedCents < 0 || refundedCents > grossCents) {
      throw new Error("Dados financeiros inválidos.");
    }
    if (projectKey !== "evolut" && !await ctx.db.query("businessProjects")
      .withIndex("by_key", q => q.eq("key", projectKey)).unique()) throw new Error("Projeto inválido.");
    const existing = await ctx.db.query("asaasReceipts").withIndex("by_payment", q => q.eq("paymentId", paymentId)).unique();
    if (existing && (existing.projectKey !== projectKey || existing.grossCents !== grossCents || existing.feeCents !== feeCents)) {
      throw new Error("Pagamento alterado. Requer conciliação.");
    }
    const entry = { projectKey, source: "asaas" as const, sourceId: paymentId, day, createdAt: Date.now() };
    if (!existing) {
      await ctx.db.insert("asaasReceipts", { paymentId, projectKey, grossCents, feeCents, refundedCents });
      await ctx.db.insert("financeEntries", { ...entry, kind: "revenue", amountCents: grossCents, description: "Recebimento Asaas" });
      if (feeCents) await ctx.db.insert("financeEntries", { ...entry, kind: "expense", amountCents: feeCents, description: "Taxa Asaas" });
      if (refundedCents) await ctx.db.insert("financeEntries", { ...entry, day: today(), kind: "expense", amountCents: refundedCents, description: "Estorno Asaas" });
    } else if (refundedCents > existing.refundedCents) {
      await ctx.db.insert("financeEntries", { ...entry, day: today(), kind: "expense",
        amountCents: refundedCents - existing.refundedCents, description: "Estorno Asaas" });
      await ctx.db.patch(existing._id, { refundedCents });
    }
    return null;
  },
});

export async function receive(ctx: ActionCtx, request: Request): Promise<Response> {
  const token = process.env.ASAAS_BUSINESS_WEBHOOK_TOKEN;
  const apiKey = process.env.ASAAS_BUSINESS_API_KEY;
  if (process.env.ASAAS_BUSINESS_ENABLED !== "true" || !apiKey ||
    !matchesSecret(request.headers.get("asaas-access-token"), token)) return new Response("Unauthorized", { status: 401 });
  const length = Number(request.headers.get("content-length") ?? 0);
  if (length > 65536) return new Response("Too large", { status: 413 });
  let event: { event?: unknown; payment?: { id?: unknown } };
  try {
    const body = await request.text();
    if (body.length > 65536) return new Response("Too large", { status: 413 });
    event = JSON.parse(body);
  } catch { return new Response("Invalid JSON", { status: 400 }); }
  if (!["PAYMENT_RECEIVED", "PAYMENT_REFUNDED", "PAYMENT_PARTIALLY_REFUNDED"].includes(String(event?.event))) {
    return new Response("Ignored", { status: 200 });
  }
  const id = event?.payment?.id;
  if (typeof id !== "string" || !/^pay_[a-zA-Z0-9]+$/.test(id) || id.length > 100) return new Response("Invalid payment", { status: 400 });
  try {
    const headers = { access_token: apiKey, "User-Agent": "EvolutBusiness" };
    const base = "https://api.asaas.com/v3/payments/" + id;
    const response = await fetch(base, { headers, signal: AbortSignal.timeout(8000) });
    if (!response.ok) throw new Error("Consulta indisponível.");
    const payment = await response.json() as {
      id?: string; externalReference?: string; status?: string; value?: number; netValue?: number; paymentDate?: string;
    };
    const projectKey = projectFromReference(payment.externalReference);
    if (!projectKey) return new Response("Unrelated payment", { status: 200 });
    if (payment.id !== id || !["RECEIVED", "REFUNDED", "PARTIALLY_REFUNDED"].includes(payment.status ?? "")) {
      throw new Error("Status ainda não conciliado.");
    }
    const gross = cents(payment.value), net = cents(payment.netValue);
    if (gross === null || net === null || net > gross) throw new Error("Valores inválidos.");
    let refunded = 0;
    if (payment.status !== "RECEIVED" || event.event !== "PAYMENT_RECEIVED") {
      const refundsResponse = await fetch(base + "/refunds", { headers, signal: AbortSignal.timeout(8000) });
      if (!refundsResponse.ok) throw new Error("Estornos indisponíveis.");
      const result = await refundsResponse.json() as unknown;
      const rows = Array.isArray(result) ? result : (result as { data?: unknown[] })?.data;
      if (!Array.isArray(rows)) throw new Error("Estornos inválidos.");
      for (const row of rows as { status?: string; value?: unknown }[]) {
        if (row.status !== "DONE") continue;
        const value = cents(row.value);
        if (value === null) throw new Error("Estorno inválido.");
        refunded += value;
      }
      if (!refunded) throw new Error("Estorno ainda não concluído.");
    }
    const day = /^\d{4}-\d{2}-\d{2}$/.test(payment.paymentDate ?? "") ? payment.paymentDate! : today();
    await ctx.runMutation(internal.asaasBusiness.record, {
      paymentId: id, projectKey, grossCents: gross, feeCents: gross - net, refundedCents: refunded, day,
    });
    return new Response("OK", { status: 200 });
  } catch {
    console.warn("Falha na conciliação Asaas. Verifique o webhook e os dados do pagamento.");
    return new Response("Retry", { status: 503 });
  }
}
