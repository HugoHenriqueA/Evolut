import { mutation, query, internalMutation } from "./_generated/server";
import { internal } from "./_generated/api";
import { v } from "convex/values";
import { authComponent } from "./auth";
import { usageNames } from "./usage-events";

const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const day = 86400000;

async function isAdmin(ctx: Parameters<typeof authComponent.safeGetAuthUser>[0]) {
  const user = await authComponent.safeGetAuthUser(ctx);
  const admins = (process.env.CONVERSION_ADMIN_EMAILS ?? "").split(",").map(s => s.trim().toLowerCase()).filter(Boolean);
  return Boolean(user?.emailVerified && admins.includes(user.email.toLowerCase()));
}

export const adminAccess = query({
  args: {},
  returns: v.boolean(),
  handler: async (ctx) => await isAdmin(ctx),
});

export const record = mutation({
  args: { event: v.string(), sessionId: v.string() },
  returns: v.boolean(),
  handler: async (ctx, args) => {
    if (!uuid.test(args.sessionId) || !(usageNames as readonly string[]).includes(args.event)) return false;
    const now = Date.now();
    const recent = await ctx.db.query("usageEvents").withIndex("by_session_created", q =>
      q.eq("sessionId", args.sessionId).gte("createdAt", now - 60000)).take(120);
    if (recent.length >= 120) return false;
    await ctx.db.insert("usageEvents", { ...args, createdAt: now });
    return true;
  },
});

export const summary = query({
  args: { days: v.union(v.literal(7), v.literal(30)) },
  handler: async (ctx, { days }) => {
    if (!await isAdmin(ctx)) return null;
    const rows = await ctx.db.query("usageEvents").withIndex("by_created", q =>
      q.gte("createdAt", Date.now() - days * day)).order("desc").take(10001);
    const sessions = new Set<string>();
    const events: Record<string, { count: number; sessions: Set<string> }> = {};
    const daily: Record<string, number> = {};
    for (const row of rows.slice(0, 10000)) {
      sessions.add(row.sessionId);
      const item = events[row.event] ??= { count: 0, sessions: new Set<string>() };
      item.count++;
      item.sessions.add(row.sessionId);
      const date = new Date(row.createdAt).toISOString().slice(0, 10);
      daily[date] = (daily[date] ?? 0) + 1;
    }
    const started = events.signup_started?.sessions ?? new Set<string>();
    const submitted = events.signup_submitted?.sessions ?? new Set<string>();
    const completed = events.onboarding_completed?.sessions ?? new Set<string>();
    const submittedFromStarted = [...started].filter(id => submitted.has(id));
    const completedFromSubmitted = submittedFromStarted.filter(id => completed.has(id));
    return { sessions: sessions.size, capped: rows.length > 10000,
      funnel: { started: started.size, submitted: submittedFromStarted.length, completed: completedFromSubmitted.length },
      events: Object.entries(events).map(([name, value]) => ({ name, count: value.count, sessions: value.sessions.size })),
      daily: Object.entries(daily).sort(([a], [b]) => a.localeCompare(b)).map(([date, count]) => ({ date, count })) };
  },
});

export const contactList = query({
  args: {},
  handler: async (ctx) => {
    if (!await isAdmin(ctx)) return null;
    return await ctx.db.query("contactRequests").withIndex("by_created").order("desc").take(100);
  },
});

export const updateContact = mutation({
  args: { id: v.id("contactRequests"), status: v.union(v.literal("new"), v.literal("contacted"), v.literal("scheduled"), v.literal("closed")),
    scheduledAt: v.optional(v.number()) },
  returns: v.null(),
  handler: async (ctx, { id, status, scheduledAt }) => {
    if (!await isAdmin(ctx)) throw new Error("Acesso negado.");
    if (status === "scheduled" && scheduledAt === undefined) throw new Error("Informe o horário combinado.");
    if (scheduledAt !== undefined && (!Number.isFinite(scheduledAt) || scheduledAt < Date.now() - day || scheduledAt > Date.now() + 90 * day)) {
      throw new Error("Horário inválido.");
    }
    await ctx.db.patch(id, { status, ...(scheduledAt !== undefined ? { scheduledAt } : {}) });
    return null;
  },
});

export const deleteContact = mutation({
  args: { id: v.id("contactRequests") },
  returns: v.null(),
  handler: async (ctx, { id }) => {
    if (!await isAdmin(ctx)) throw new Error("Acesso negado.");
    await ctx.db.delete(id);
    return null;
  },
});

export const pruneUsage = internalMutation({
  args: {},
  handler: async (ctx) => {
    const rows = await ctx.db.query("usageEvents").withIndex("by_created", q =>
      q.lt("createdAt", Date.now() - 30 * day)).take(200);
    for (const row of rows) await ctx.db.delete(row._id);
    const contacts = await ctx.db.query("contactRequests").withIndex("by_created", q =>
      q.lt("createdAt", Date.now() - 90 * day)).take(100);
    for (const row of contacts) await ctx.db.delete(row._id);
    if (rows.length === 200 || contacts.length === 100) await ctx.scheduler.runAfter(0, internal.usage.pruneUsage, {});
  },
});
