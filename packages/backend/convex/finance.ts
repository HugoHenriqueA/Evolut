import { mutation, query } from "./_generated/server";
import { v } from "convex/values";
import { isConversionAdmin } from "./conversion-admin";
import { queueAdminAlert } from "./notification-queue";

const kind = v.union(v.literal("revenue"), v.literal("expense"));
const validDay = (day: string) => /^\d{4}-\d{2}-\d{2}$/.test(day) &&
  !Number.isNaN(Date.parse(day + "T12:00:00Z")) && new Date(day + "T12:00:00Z").toISOString().slice(0, 10) === day;

export const list = query({
  args: { month: v.string() },
  handler: async (ctx, { month }) => {
    if (!await isConversionAdmin(ctx) || !/^\d{4}-(0[1-9]|1[0-2])$/.test(month)) return null;
    const rows = await ctx.db.query("financeEntries").withIndex("by_project_day", q =>
      q.eq("projectKey", "evolut").gte("day", month + "-01").lte("day", month + "-31")).order("desc").take(1001);
    const legacy = await ctx.db.query("financeEntries").withIndex("by_project_day", q =>
      q.eq("projectKey", undefined).gte("day", month + "-01").lte("day", month + "-31")).order("desc").take(1001);
    rows.push(...legacy);
    rows.sort((a, b) => b.day.localeCompare(a.day) || b.createdAt - a.createdAt);
    const entries = rows.slice(0, 1000);
    return { entries, capped: rows.length > 1000,
      revenue: entries.filter(e => e.kind === "revenue").reduce((a, e) => a + e.amountCents, 0),
      expense: entries.filter(e => e.kind === "expense").reduce((a, e) => a + e.amountCents, 0) };
  },
});

export const add = mutation({
  args: { kind, amountCents: v.number(), day: v.string(), description: v.string(), projectKey: v.optional(v.string()) },
  returns: v.null(),
  handler: async (ctx, args) => {
    if (!await isConversionAdmin(ctx)) throw new Error("Acesso negado.");
    if (args.projectKey && args.projectKey !== "evolut" && !await ctx.db.query("businessProjects")
      .withIndex("by_key", q => q.eq("key", args.projectKey!)).unique()) throw new Error("Projeto inválido.");
    const description = args.description.trim();
    if (!validDay(args.day) || !Number.isSafeInteger(args.amountCents) || args.amountCents < 1 ||
      args.amountCents > 100000000 || !description || description.length > 120) throw new Error("Lançamento inválido.");
    await ctx.db.insert("financeEntries", { ...args, projectKey: args.projectKey ?? "evolut", description, createdAt: Date.now() });
    await queueAdminAlert(ctx, "finance");
    return null;
  },
});

export const remove = mutation({
  args: { id: v.id("financeEntries") },
  returns: v.null(),
  handler: async (ctx, { id }) => {
    if (!await isConversionAdmin(ctx)) throw new Error("Acesso negado.");
    const entry = await ctx.db.get(id);
    if (entry?.source === "asaas") throw new Error("Lançamentos sincronizados não podem ser excluídos.");
    await ctx.db.delete(id);
    await queueAdminAlert(ctx, "finance");
    return null;
  },
});
