import { mutation, query, internalMutation } from "./_generated/server";
import { internal } from "./_generated/api";
import { v } from "convex/values";
import { getAppUser } from "./auth";
import { isConversionAdmin } from "./conversion-admin";
import { TERMS_VERSION } from "./terms-version";
import { queueAdminAlert } from "./notification-queue";

export const sendAccountFeedback = mutation({
  args: { message: v.string() },
  returns: v.boolean(),
  handler: async (ctx, { message }) => {
    const user = await getAppUser(ctx);
    const text = message.trim();
    if (!user?.emailVerified || !text || text.length > 500) return false;
    const accepted = await ctx.db.query("termsAcceptances").withIndex("by_user_version", q =>
      q.eq("userId", String(user._id)).eq("version", TERMS_VERSION)).unique();
    if (!accepted) return false;
    const previous = await ctx.db.query("productFeedback").withIndex("by_user", q =>
      q.eq("userId", String(user._id))).order("desc").first();
    if (previous && Date.now() - previous.createdAt < 60000) return false;
    await ctx.db.insert("productFeedback", { message: text, userId: String(user._id), email: user.email,
      createdAt: Date.now(), reviewed: false });
    await queueAdminAlert(ctx, "feedback");
    return true;
  },
});

export const sendFeedback = mutation({
  args: { message: v.string(), identify: v.boolean() },
  returns: v.boolean(),
  handler: async (ctx, { message, identify }) => {
    const user = await getAppUser(ctx);
    const text = message.trim();
    if (!user || !text || text.length > 500) return false;
    const accepted = await ctx.db.query("termsAcceptances").withIndex("by_user_version", q =>
      q.eq("userId", String(user._id)).eq("version", TERMS_VERSION)).unique();
    if (!accepted) return false;
    const previous = await ctx.db.query("productFeedback").withIndex("by_user", q => q.eq("userId", String(user._id))).order("desc").first();
    if (previous && Date.now() - previous.createdAt < 60000) return false;
    await ctx.db.insert("productFeedback", { message: text, userId: String(user._id),
      ...(identify && user.emailVerified ? { email: user.email } : {}), createdAt: Date.now(), reviewed: false });
    return true;
  },
});

export const feedbackList = query({
  args: {},
  handler: async (ctx) => {
    if (!await isConversionAdmin(ctx)) return null;
    const rows = await ctx.db.query("productFeedback").withIndex("by_created").order("desc").take(100);
    return rows.map(({ _id, message, email, createdAt, reviewed }) => ({ _id, message, email, createdAt, reviewed }));
  },
});

export const reviewFeedback = mutation({
  args: { id: v.id("productFeedback") },
  returns: v.null(),
  handler: async (ctx, { id }) => {
    if (!await isConversionAdmin(ctx)) throw new Error("Acesso negado.");
    await ctx.db.patch(id, { reviewed: true });
    return null;
  },
});

export const pruneProductFeedback = internalMutation({
  args: {},
  handler: async (ctx) => {
    const rows = await ctx.db.query("productFeedback").withIndex("by_created", q =>
      q.lt("createdAt", Date.now() - 90 * 86400000)).take(200);
    for (const row of rows) await ctx.db.delete(row._id);
    if (rows.length === 200) await ctx.scheduler.runAfter(0, internal.product.pruneProductFeedback, {});
  },
});
