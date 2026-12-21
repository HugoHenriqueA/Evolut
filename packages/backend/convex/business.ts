import { v } from "convex/values";
import { query, mutation, internalQuery, internalMutation, internalAction, type QueryCtx } from "./_generated/server";
import { internal } from "./_generated/api";
import { isConversionAdmin } from "./conversionAdmin";
import { sendAdminEmail } from "./notifications";

const DAY = 86400000;
const baseProject = { key: "evolut", name: "Evolut Fit" };

function brazilMonth() {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Sao_Paulo", year: "numeric", month: "2-digit",
  }).formatToParts(new Date());
  return parts.find(p => p.type === "year")!.value + "-" + parts.find(p => p.type === "month")!.value;
}

async function snapshot(ctx: QueryCtx, month: string) {
  const projects = await ctx.db.query("businessProjects").withIndex("by_key").take(100);
  const entries = await ctx.db.query("financeEntries").withIndex("by_day", q =>
    q.gte("day", month + "-01").lte("day", month + "-31")).take(10001);
  const all = [baseProject, ...projects.map(p => ({ key: p.key, name: p.name }))];
  const totals = all.map(p => ({ ...p, revenue: 0, expense: 0 }));
  for (const e of entries.slice(0, 10000)) {
    const total = totals.find(p => p.key === (e.projectKey ?? "evolut"));
    if (total) total[e.kind] += e.amountCents;
  }
  return { projects: totals, capped: entries.length > 10000 || projects.length === 100 };
}

export const overview = query({
  args: { month: v.string() },
  handler: async (ctx, { month }) => {
    if (!await isConversionAdmin(ctx)) return null;
    if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(month)) throw new Error("Mês inválido.");
    const summary = await snapshot(ctx, month);
    const tasks = await ctx.db.query("businessTasks").withIndex("by_due").order("desc").take(500);
    return { ...summary, tasks: tasks.sort((a, b) => a.dueAt - b.dueAt), tasksCapped: tasks.length === 500 };
  },
});

export const createProject = mutation({
  args: { name: v.string() }, returns: v.null(),
  handler: async (ctx, { name }) => {
    if (!await isConversionAdmin(ctx)) throw new Error("Acesso negado.");
    name = name.trim();
    const key = name.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase()
      .replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
    if (!key || name.length > 60 || key === "evolut") throw new Error("Nome inválido ou já usado.");
    const existing = await ctx.db.query("businessProjects").withIndex("by_key", q => q.eq("key", key)).unique();
    const count = await ctx.db.query("businessProjects").withIndex("by_key").take(100);
    if (existing || count.length >= 100) throw new Error("Projeto existente ou limite atingido.");
    await ctx.db.insert("businessProjects", { key, name, createdAt: Date.now() });
    return null;
  },
});

export const createTask = mutation({
  args: { projectKey: v.string(), title: v.string(), dueAt: v.number(), remind: v.boolean() },
  returns: v.null(),
  handler: async (ctx, args) => {
    if (!await isConversionAdmin(ctx)) throw new Error("Acesso negado.");
    const title = args.title.trim();
    if (!title || title.length > 120 || !Number.isFinite(args.dueAt) ||
      args.dueAt < Date.now() || args.dueAt > Date.now() + 365 * DAY) throw new Error("Tarefa inválida.");
    if (args.projectKey !== "evolut" && !await ctx.db.query("businessProjects")
      .withIndex("by_key", q => q.eq("key", args.projectKey)).unique()) throw new Error("Projeto inválido.");
    const id = await ctx.db.insert("businessTasks", { ...args, title, done: false, createdAt: Date.now() });
    if (args.remind) await ctx.scheduler.runAt(args.dueAt, internal.business.remindTask, { id });
    return null;
  },
});

export const setTaskDone = mutation({
  args: { id: v.id("businessTasks"), done: v.boolean() }, returns: v.null(),
  handler: async (ctx, { id, done }) => {
    if (!await isConversionAdmin(ctx)) throw new Error("Acesso negado.");
    const task = await ctx.db.get(id);
    if (!task) throw new Error("Tarefa não encontrada.");
    await ctx.db.patch(id, { done });
    return null;
  },
});

export const taskForReminder = internalQuery({
  args: { id: v.id("businessTasks") },
  handler: async (ctx, { id }) => {
    const task = await ctx.db.get(id);
    return task && !task.done && task.remind && !task.reminderSentAt ? task : null;
  },
});

export const markReminded = internalMutation({
  args: { id: v.id("businessTasks") }, returns: v.null(),
  handler: async (ctx, { id }) => {
    if (await ctx.db.get(id)) await ctx.db.patch(id, { reminderSentAt: Date.now() });
    return null;
  },
});

export const remindTask = internalAction({
  args: { id: v.id("businessTasks"), attempt: v.optional(v.number()) },
  handler: async (ctx, { id, attempt = 0 }): Promise<null> => {
    const task = await ctx.runQuery(internal.business.taskForReminder, { id });
    if (!task) return null;
    const sent = await sendAdminEmail("Lembrete da agenda", task.title, "/admin/negocios");
    if (sent) await ctx.runMutation(internal.business.markReminded, { id });
    else if (attempt < 2) await ctx.scheduler.runAfter(60000 * (attempt + 1), internal.business.remindTask, { id, attempt: attempt + 1 });
    return null;
  },
});

export const museSummary = internalQuery({
  args: {},
  handler: async ctx => {
    const month = brazilMonth();
    const data = await snapshot(ctx, month);
    const tasks = await ctx.db.query("businessTasks").withIndex("by_due", q =>
      q.gte("dueAt", Date.now())).take(50);
    return { month, currency: "BRL", unit: "cents", ...data,
      tasks: tasks.filter(t => !t.done).map(t => ({ projectKey: t.projectKey, title: t.title, dueAt: t.dueAt })) };
  },
});

// Aggregate operational data only. Never include messages, identities or health records.
export const museProductSummary = internalQuery({
  args: {},
  handler: async ctx => {
    const since = Date.now() - 7 * DAY;
    const events = await ctx.db.query("usageEvents").withIndex("by_created", q =>
      q.gte("createdAt", since)).order("desc").take(2001);
    const counts: Record<string, number> = {};
    const sessions = new Set<string>();
    for (const event of events.slice(0, 2000)) {
      counts[event.event] = (counts[event.event] ?? 0) + 1;
      sessions.add(event.sessionId);
    }
    const waiting = await ctx.db.query("supportTickets").withIndex("by_status_updated", q =>
      q.eq("status", "waiting")).take(1001);
    const feedback = await ctx.db.query("productFeedback").withIndex("by_created", q =>
      q.gte("createdAt", since)).order("desc").take(2001);
    return {
      periodDays: 7, usage: { sessions: sessions.size, events: counts, capped: events.length > 2000 },
      support: { waiting: Math.min(waiting.length, 1000), capped: waiting.length > 1000 },
      feedback: { received: Math.min(feedback.length, 2000), unreviewed: feedback.slice(0, 2000).filter(f => !f.reviewed).length,
        capped: feedback.length > 2000 },
    };
  },
});
