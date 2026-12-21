import { mutation, query } from "./_generated/server";
import { v } from "convex/values";
import { getAppUser } from "./auth";
import { TERMS_VERSION } from "./terms-version";

export const status = query({
  args: {},
  returns: v.boolean(),
  handler: async (ctx) => {
    const user = await getAppUser(ctx);
    if (!user) return false;
    return Boolean(await ctx.db.query("termsAcceptances").withIndex("by_user_version", q =>
      q.eq("userId", String(user._id)).eq("version", TERMS_VERSION)).unique());
  },
});

export const accept = mutation({
  args: { version: v.string(), agreed: v.literal(true) },
  returns: v.null(),
  handler: async (ctx, { version }) => {
    const user = await getAppUser(ctx);
    if (!user || version !== TERMS_VERSION) throw new Error("Não foi possível registrar o aceite.");
    const previous = await ctx.db.query("termsAcceptances").withIndex("by_user_version", q =>
      q.eq("userId", String(user._id)).eq("version", version)).unique();
    if (!previous) await ctx.db.insert("termsAcceptances", { userId: String(user._id), version, acceptedAt: Date.now() });
    return null;
  },
});
