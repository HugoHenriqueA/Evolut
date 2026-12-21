import type { MutationCtx } from "./_generated/server";
import { internal } from "./_generated/api";

export type AlertKind = "signup" | "deletion" | "ticket" | "feedback" | "contact" | "finance";

export async function queueAdminAlert(ctx: MutationCtx, kind: AlertKind) {
  const now = Date.now();
  const bucket = Math.floor(now / 300000);
  const existing = await ctx.db.query("adminActivity").withIndex("by_kind_bucket", q =>
    q.eq("kind", kind).eq("bucket", bucket)).first();
  await ctx.db.insert("adminActivity", { kind, bucket, createdAt: now });
  if (!existing) await ctx.scheduler.runAfter(0, internal.notifications.deliver, { kind });
}
