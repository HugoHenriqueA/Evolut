import { mutation, query, internalMutation } from "./_generated/server";
import { internal } from "./_generated/api";
import { v } from "convex/values";
import { authComponent } from "./auth";
import { normalizePhone } from "./phone";

const reason = v.union(v.literal("price"), v.literal("trust"), v.literal("time"), v.literal("features"), v.literal("error"), v.literal("other"));
const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const day = 86400000;

export const submitFeedback = mutation({
  args: { reason, visitorId: v.string(), contact: v.optional(v.object({
    phone: v.string(), consent: v.literal(true), preferredAt: v.optional(v.number()),
  })) },
  returns: v.boolean(),
  handler: async (ctx, args) => {
    if (!uuid.test(args.visitorId)) return false;
    const now = Date.now();
    const phone = args.contact ? normalizePhone(args.contact.phone) : null;
    if (args.contact && (!phone || (args.contact.preferredAt !== undefined &&
        (!Number.isFinite(args.contact.preferredAt) || args.contact.preferredAt < now || args.contact.preferredAt > now + 90 * day)))) return false;
    const recent = await ctx.db.query("conversionFeedback").withIndex("by_visitor_created", q =>
      q.eq("visitorId", args.visitorId).gte("createdAt", now - day)).take(3);
    if (recent.length >= 3) return false;
    const global = await ctx.db.query("conversionFeedback").withIndex("by_created", q =>
      q.gte("createdAt", now - 60000)).take(100);
    if (global.length >= 100) return false;
    await ctx.db.insert("conversionFeedback", { reason: args.reason, visitorId: args.visitorId, createdAt: now });
    if (args.contact && phone) await ctx.db.insert("contactRequests", {
      phone, reason: args.reason, consentAt: now, createdAt: now, status: "new",
      ...(args.contact.preferredAt !== undefined ? { preferredAt: args.contact.preferredAt } : {}),
    });
    return true;
  },
});

export const feedbackSummary = query({
  args: {},
  handler: async (ctx) => {
    const user = await authComponent.safeGetAuthUser(ctx);
    const admins = (process.env.CONVERSION_ADMIN_EMAILS ?? "").split(",").map(s => s.trim().toLowerCase()).filter(Boolean);
    if (!user?.emailVerified || !admins.includes(user.email.toLowerCase())) return null;
    const rows = await ctx.db.query("conversionFeedback").withIndex("by_created", q =>
      q.gte("createdAt", Date.now() - 30 * day)).take(2001);
    const counts = { price: 0, trust: 0, time: 0, features: 0, error: 0, other: 0 };
    for (const row of rows.slice(0, 2000)) counts[row.reason]++;
    return { counts, total: Math.min(rows.length, 2000), capped: rows.length > 2000 };
  },
});

export const pruneFeedback = internalMutation({
  args: {},
  handler: async (ctx) => {
    const rows = await ctx.db.query("conversionFeedback").withIndex("by_created", q =>
      q.lt("createdAt", Date.now() - 90 * day)).take(200);
    for (const row of rows) await ctx.db.delete(row._id);
    if (rows.length === 200) await ctx.scheduler.runAfter(0, internal.insights.pruneFeedback, {});
  },
});
