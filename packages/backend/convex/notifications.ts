import { internalAction, internalMutation, internalQuery } from "./_generated/server";
import { internal } from "./_generated/api";
import { v } from "convex/values";

const kindValidator = v.union(v.literal("signup"), v.literal("deletion"), v.literal("ticket"), v.literal("feedback"), v.literal("contact"), v.literal("finance"));
const titles = {
  signup: "Novo cadastro verificado", deletion: "Conta excluída", ticket: "Novo chamado de ajuda", feedback: "Novo feedback",
  contact: "Novo pedido de contato", finance: "Movimentação financeira manual",
};
const eventLabels: Record<string, string> = {
  landing_view: "Entradas", signup_started: "Cadastros iniciados", signup_submitted: "Contas criadas",
  login_success: "Logins", onboarding_completed: "Perfis concluídos", screen_home: "Tela inicial",
  screen_workouts: "Tela de treinos", screen_nutrition: "Tela de nutrição", screen_evolution: "Tela de evolução",
  screen_more: "Menu Mais", screen_achievements: "Medalhas", screen_identity: "Perfil",
  screen_movement: "Movimento", plans_viewed: "Página de planos", launch_selected: "Oferta selecionada",
  workout_started: "Treinos iniciados", workout_saved: "Treinos salvos", water_added: "Água registrada",
  meal_added: "Refeições registradas",
};

export async function sendAdminEmail(subject: string, body: string, path: string): Promise<boolean> {
  const to = process.env.CONVERSION_ADMIN_EMAILS?.trim();
  const base = process.env.CLIENT_URL;
  if (!to || !/^[^@,\s]+@[^@,\s]+\.[^@,\s]+$/.test(to) || !base) return false;
  let url: URL;
  try {
    url = new URL(path, base);
    if (url.protocol !== "https:") return false;
  } catch { return false; }
  const text = body + "\n\nPainel privado: " + url.href;
  const resend = Boolean(process.env.RESEND_API_KEY && process.env.AUTH_EMAIL_FROM);
  const brevo = Boolean(process.env.BREVO_API_KEY && process.env.BREVO_SENDER_EMAIL);
  if (!resend && !brevo) return false;
  try {
    const response = await fetch(resend ? "https://api.resend.com/emails" : "https://api.brevo.com/v3/smtp/email", {
      method: "POST",
      headers: resend ? { Authorization: "Bearer " + process.env.RESEND_API_KEY, "Content-Type": "application/json" } :
        { "api-key": process.env.BREVO_API_KEY!, "Content-Type": "application/json" },
      body: JSON.stringify(resend ? { from: process.env.AUTH_EMAIL_FROM, to: [to], subject, text } :
        { sender: { name: "Evolut Fit", email: process.env.BREVO_SENDER_EMAIL }, to: [{ email: to }], subject, textContent: text }),
      signal: AbortSignal.timeout(8000),
    });
    if (!response.ok) console.warn("Falha no aviso administrativo.");
    return response.ok;
  } catch { console.warn("Falha no aviso administrativo."); return false; }
}

const send = sendAdminEmail;

export const deliver = internalAction({
  args: { kind: kindValidator, attempt: v.optional(v.number()) },
  handler: async (ctx, { kind, attempt = 0 }): Promise<boolean> => {
    const path = kind === "ticket" ? "/admin/conversao/ajuda" : "/admin/conversao";
    const sent = await send("Evolut Fit · " + titles[kind], "Há uma nova atividade no Evolut Fit. Consulte os detalhes no painel.", path);
    if (!sent && attempt < 2) await ctx.scheduler.runAfter(60000 * (attempt + 1), internal.notifications.deliver, { kind, attempt: attempt + 1 });
    return sent;
  },
});

export const digestData = internalQuery({
  args: { since: v.number(), until: v.number() },
  handler: async (ctx, { since, until }) => {
    const activity = await ctx.db.query("adminActivity").withIndex("by_created", q =>
      q.gte("createdAt", since).lt("createdAt", until)).take(10001);
    const usage = await ctx.db.query("usageEvents").withIndex("by_created", q =>
      q.gte("createdAt", since).lt("createdAt", until)).take(10001);
    const counts = { signup: 0, deletion: 0, ticket: 0, feedback: 0, contact: 0, finance: 0 };
    for (const row of activity.slice(0, 10000)) counts[row.kind]++;
    const events: Record<string, number> = {};
    for (const row of usage.slice(0, 10000)) events[row.event] = (events[row.event] ?? 0) + 1;
    return { counts, events, capped: activity.length > 10000 || usage.length > 10000 };
  },
});

export const sendDaily = internalAction({
  args: { until: v.optional(v.number()), attempt: v.optional(v.number()) },
  handler: async (ctx, args): Promise<boolean> => {
    const until = args.until ?? Date.now(), since = until - 86400000;
    const data = await ctx.runQuery(internal.notifications.digestData, { since, until });
    const events = Object.entries(data.events).sort((a, b) => b[1] - a[1])
      .map(([name, count]) => (eventLabels[name] ?? name) + ": " + count).join("\n") || "Sem eventos de uso com consentimento.";
    const c = data.counts;
    const business = await ctx.runQuery(internal.business.museSummary, {});
    const revenue = business.projects.reduce((n, p) => n + p.revenue, 0);
    const expense = business.projects.reduce((n, p) => n + p.expense, 0);
    const brl = (cents: number) => (cents / 100).toFixed(2).replace(".", ",");
    const upcoming = business.tasks.filter(t => t.dueAt <= until + 86400000).length;
    const body = [
      "Resumo das últimas 24 horas",
      "Cadastros verificados: " + c.signup, "Contas excluídas: " + c.deletion, "Chamados: " + c.ticket,
      "Feedbacks: " + c.feedback, "Pedidos de contato: " + c.contact,
      "Alterações financeiras manuais: " + c.finance, "Uso registrado com consentimento:", events,
      "Central de negócios · " + business.month,
      "Receitas lançadas: R$ " + brl(revenue), "Despesas lançadas: R$ " + brl(expense),
      "Saldo estimado: R$ " + brl(revenue - expense), "Tarefas próximas em até 24h: " + upcoming,
      ...(business.capped ? ["Financeiro limitado aos primeiros 10.000 lançamentos."] : []),
      ...(data.capped ? ["Contagens limitadas aos primeiros 10.000 registros por grupo."] : []),
    ].join("\n");
    const sent = await send("Evolut Fit · Resumo diário", body, "/admin/conversao");
    const attempt = args.attempt ?? 0;
    if (!sent && attempt < 2) await ctx.scheduler.runAfter(60000 * (attempt + 1), internal.notifications.sendDaily, { until, attempt: attempt + 1 });
    return sent;
  },
});

export const prune = internalMutation({
  args: {},
  handler: async (ctx) => {
    const rows = await ctx.db.query("adminActivity").withIndex("by_created", q =>
      q.lt("createdAt", Date.now() - 35 * 86400000)).take(200);
    for (const row of rows) await ctx.db.delete(row._id);
    if (rows.length === 200) await ctx.scheduler.runAfter(0, internal.notifications.prune, {});
  },
});
