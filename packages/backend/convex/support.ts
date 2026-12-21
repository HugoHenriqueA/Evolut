import { mutation, query, internalMutation } from "./_generated/server";
import { internal } from "./_generated/api";
import { v } from "convex/values";
import { getAppUser } from "./auth";
import { isConversionAdmin } from "./conversion-admin";
import { queueAdminAlert } from "./notification-queue";

const day = 86400000;
async function member(ctx: Parameters<typeof getAppUser>[0]) {
  const user = await getAppUser(ctx);
  return user?.emailVerified ? user : null;
}
function clean(value: string, max: number) {
  const text = value.trim();
  if (!text || text.length > max) throw new Error("Texto inválido.");
  return text;
}

export const create = mutation({
  args: { subject: v.string(), text: v.string() },
  returns: v.id("supportTickets"),
  handler: async (ctx, args) => {
    const user = await member(ctx);
    if (!user) throw new Error("Entre com um e-mail verificado.");
    const subject = clean(args.subject, 100), text = clean(args.text, 2000);
    const now = Date.now();
    const recent = await ctx.db.query("supportTickets").withIndex("by_user_updated", q =>
      q.eq("userId", String(user._id)).gte("updatedAt", now - day)).take(5);
    if (recent.length >= 5) throw new Error("Limite diário de chamados atingido.");
    const id = await ctx.db.insert("supportTickets", { userId: String(user._id), email: user.email,
      subject, status: "waiting", messageCount: 1, createdAt: now, updatedAt: now });
    await ctx.db.insert("supportMessages", { ticketId: id, author: "user", text, createdAt: now });
    await queueAdminAlert(ctx, "ticket");
    return id;
  },
});

export const mine = query({
  args: {},
  handler: async (ctx) => {
    const user = await member(ctx);
    if (!user) return null;
    return await ctx.db.query("supportTickets").withIndex("by_user_updated", q => q.eq("userId", String(user._id))).order("desc").take(50);
  },
});

export const inbox = query({
  args: {},
  handler: async (ctx) => {
    if (!await isConversionAdmin(ctx)) return null;
    return await ctx.db.query("supportTickets").withIndex("by_updated").order("desc").take(100);
  },
});

export const thread = query({
  args: { id: v.id("supportTickets") },
  handler: async (ctx, { id }) => {
    const user = await member(ctx);
    if (!user) return null;
    const ticket = await ctx.db.get(id);
    if (!ticket || (ticket.userId !== String(user._id) && !await isConversionAdmin(ctx))) return null;
    const messages = await ctx.db.query("supportMessages").withIndex("by_ticket", q => q.eq("ticketId", id)).take(100);
    return { ticket, messages };
  },
});

export const reply = mutation({
  args: { id: v.id("supportTickets"), text: v.string(), asAdmin: v.boolean() },
  returns: v.null(),
  handler: async (ctx, { id, text, asAdmin }) => {
    const user = await member(ctx);
    if (!user || (asAdmin && !await isConversionAdmin(ctx))) throw new Error("Acesso negado.");
    const ticket = await ctx.db.get(id);
    if (!ticket || (!asAdmin && ticket.userId !== String(user._id))) throw new Error("Acesso negado.");
    if (ticket.messageCount >= 100) throw new Error("Limite de mensagens atingido.");
    const body = clean(text, 2000);
    const last = await ctx.db.query("supportMessages").withIndex("by_ticket", q => q.eq("ticketId", id)).order("desc").first();
    if (last?.author === (asAdmin ? "admin" : "user") && Date.now() - last.createdAt < 3000) throw new Error("Aguarde antes de enviar.");
    const now = Date.now();
    await ctx.db.insert("supportMessages", { ticketId: id, author: asAdmin ? "admin" : "user", text: body, createdAt: now });
    await ctx.db.patch(id, { status: asAdmin ? "answered" : "waiting", updatedAt: now, messageCount: ticket.messageCount + 1 });
  if (!asAdmin) await queueAdminAlert(ctx, "ticket");
    return null;
  },
});

export const close = mutation({
  args: { id: v.id("supportTickets"), asAdmin: v.boolean() },
  returns: v.null(),
  handler: async (ctx, { id, asAdmin }) => {
    const user = await member(ctx);
    if (!user || (asAdmin && !await isConversionAdmin(ctx))) throw new Error("Acesso negado.");
    const ticket = await ctx.db.get(id);
    if (!ticket || (!asAdmin && ticket.userId !== String(user._id))) throw new Error("Acesso negado.");
    await ctx.db.patch(id, { status: "closed", updatedAt: Date.now() });
    return null;
  },
});

async function removeTicket(ctx: Parameters<typeof removeTicketData>[0], id: Parameters<typeof removeTicketData>[1]) {
  await removeTicketData(ctx, id);
}
async function removeTicketData(ctx: import("./_generated/server").MutationCtx, id: import("./_generated/dataModel").Id<"supportTickets">) {
  const messages = await ctx.db.query("supportMessages").withIndex("by_ticket", q => q.eq("ticketId", id)).take(100);
  for (const message of messages) await ctx.db.delete(message._id);
  await ctx.db.delete(id);
}

export const deleteUserData = internalMutation({
  args: { userId: v.string() },
  handler: async (ctx, { userId }) => {
    const tickets = await ctx.db.query("supportTickets").withIndex("by_user_updated", q => q.eq("userId", userId)).take(3);
    for (const ticket of tickets) await removeTicket(ctx, ticket._id);
    if (tickets.length === 3) await ctx.scheduler.runAfter(0, internal.support.deleteUserData, { userId });
  },
});

export const pruneClosed = internalMutation({
  args: {},
  handler: async (ctx) => {
    const tickets = await ctx.db.query("supportTickets").withIndex("by_status_updated", q =>
      q.eq("status", "closed").lt("updatedAt", Date.now() - 180 * day)).take(3);
    for (const ticket of tickets) await removeTicket(ctx, ticket._id);
    if (tickets.length === 3) await ctx.scheduler.runAfter(0, internal.support.pruneClosed, {});
  },
});
