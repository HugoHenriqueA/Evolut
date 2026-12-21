import { createClient, type AuthFunctions, type GenericCtx } from "@convex-dev/better-auth";
import { convex } from "@convex-dev/better-auth/plugins";
import { v } from "convex/values";
import { components, internal } from "./_generated/api";
import type { DataModel } from "./_generated/dataModel";
import { internalMutation, query } from "./_generated/server";
import { betterAuth } from "better-auth/minimal";
import { APIError, createAuthMiddleware } from "better-auth/api";
import authConfig from "./auth.config";
import { registrationDetails } from "./registrationDetails";

const siteUrl = process.env.SITE_URL!;
const clientUrl = process.env.CLIENT_URL;
const requireVerifiedEmail = process.env.AUTH_REQUIRE_VERIFIED_EMAIL === "true";
const verificationExpirySeconds = 60 * 60;
const trustedOrigins = [
  ...(process.env.NODE_ENV === "production" ? [] : ["http://localhost:3001"]),
  ...(clientUrl ? [new URL(clientUrl).origin] : []),
  ...(process.env.DEV_CLIENT_ORIGINS?.split(",").map((url) => new URL(url.trim()).origin) ?? []),
];

function authEmailConfigured() {
  return Boolean(
    (process.env.RESEND_API_KEY && process.env.AUTH_EMAIL_FROM) ||
    (process.env.BREVO_API_KEY && process.env.BREVO_SENDER_EMAIL),
  );
}

async function sendAuthEmail(email: string, subject: string, content: string) {
  const useResend = Boolean(process.env.RESEND_API_KEY && process.env.AUTH_EMAIL_FROM);
  const response = useResend
    ? await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ from: process.env.AUTH_EMAIL_FROM, to: [email], subject, text: content }),
      })
    : await fetch("https://api.brevo.com/v3/smtp/email", {
        method: "POST",
        headers: {
          "api-key": process.env.BREVO_API_KEY!,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          sender: { name: "Evolut Fit", email: process.env.BREVO_SENDER_EMAIL },
          to: [{ email }], subject, textContent: content,
        }),
      });
  if (!response.ok) throw new Error("O provedor recusou o envio do e-mail de autenticação.");
}

function sendPasswordResetEmail(email: string, url: string) {
  return sendAuthEmail(email, "Recupere sua senha do Evolut Fit", [
    "Para criar uma nova senha do Evolut Fit, abra este link de uso único.",
    url,
    "Se você não pediu esta alteração, ignore esta mensagem.",
  ].join("\n\n"));
}

async function sendVerificationEmail(email: string, token: string) {
  if (!clientUrl) return;
  const link = new URL("/confirmar-email", clientUrl);
  link.searchParams.set("token", token);
  try {
    await sendAuthEmail(email, "Confirme seu e-mail no Evolut Fit", [
      "Abra o link abaixo e confirme o endereço usado para criar sua conta no Evolut Fit.",
      link.href,
      "O link expira em 1 hora. Se você não solicitou a confirmação, ignore este e-mail.",
    ].join("\n\n"));
  } catch {
    // Keep resend responses generic and leave the address unverified if delivery fails.
    console.warn("Falha no envio do e-mail de confirmação.");
  }
}

function validNewPassword(password: unknown) {
  return typeof password === "string" && password.length >= 8 && password.length <= 128 &&
    /\p{L}/u.test(password) && /\p{N}/u.test(password);
}

const authFunctions: AuthFunctions = internal.auth;

export const authComponent = createClient<DataModel>(components.betterAuth, {
  authFunctions,
  triggers: {
    user: {
      onDelete: async (ctx, user): Promise<void> => {
        await ctx.scheduler.runAfter(0, internal.auth.deleteEvolutData, { userId: String(user._id) });
      },
    },
  },
});

export const { onCreate, onUpdate, onDelete } = authComponent.triggersApi();

export const deleteEvolutData = internalMutation({
  args: { userId: v.string() },
  returns: v.null(),
  handler: async (ctx, { userId }) => {
    const batchSize = 10;
    const batches = await Promise.all([
      ctx.db.query("profiles").withIndex("by_user", (q) => q.eq("userId", userId)).take(batchSize),
      ctx.db.query("nutritionIntakes").withIndex("by_user", (q) => q.eq("userId", userId)).take(batchSize),
      ctx.db.query("hydrationEntries").withIndex("by_user_day", (q) => q.eq("userId", userId)).take(batchSize),
      ctx.db.query("meals").withIndex("by_user_day", (q) => q.eq("userId", userId)).take(batchSize),
      ctx.db.query("workoutSessions").withIndex("by_user_day", (q) => q.eq("userId", userId)).take(batchSize),
      ctx.db.query("weightLogs").withIndex("by_user_day", (q) => q.eq("userId", userId)).take(batchSize),
      ctx.db.query("foodCatalog").withIndex("by_user", (q) => q.eq("userId", userId)).take(batchSize),
      ctx.db.query("movementRoutes").withIndex("by_user_log", (q) => q.eq("userId", userId)).take(batchSize),
      ctx.db.query("movementLogs").withIndex("by_user_day", (q) => q.eq("userId", userId)).take(batchSize),
      ctx.db.query("challengeMembers").withIndex("by_user_week", (q) => q.eq("userId", userId)).take(batchSize),
    ]);
    await Promise.all(batches.flat().map((row) => ctx.db.delete(row._id)));
    if (batches.some((rows) => rows.length === batchSize)) {
      await ctx.scheduler.runAfter(0, internal.auth.deleteEvolutData, { userId });
    }
    return null;
  },
});

export async function getAppUser(ctx: GenericCtx<DataModel>) {
  const user = await authComponent.safeGetAuthUser(ctx);
  return requireVerifiedEmail && !user?.emailVerified ? null : user;
}

function createAuth(ctx: GenericCtx<DataModel>) {
  const emailAvailable = authEmailConfigured();
  const verificationAvailable = requireVerifiedEmail && emailAvailable && Boolean(clientUrl);
  return betterAuth({
    baseURL: siteUrl,
    trustedOrigins,
    database: authComponent.adapter(ctx),
    user: { deleteUser: { enabled: true } },
    databaseHooks: {
      user: {
        create: {
          after: async (user, request): Promise<void> => {
            if (request?.path !== "/sign-up/email") return;
            const details = registrationDetails(request.body);
            if ("error" in details) throw new APIError("BAD_REQUEST", details.error);
            if (!("runMutation" in ctx)) throw new Error("Signup requires a writable Convex context.");
            await ctx.runMutation(internal.evolut.recordSignup, {
              userId: user.id, name: user.name, mobilePhone: details.mobilePhone, acceptedVersion: details.termsVersion,
            });
          },
        },
      },
    },
    ...(requireVerifiedEmail ? {
      rateLimit: {
        enabled: true,
        storage: "database",
        customRules: { "/send-verification-email": { window: 60, max: 3 } },
      },
    } : {}),
    hooks: {
      before: createAuthMiddleware(async (ctx) => {
        if (ctx.path === "/delete-user" && !ctx.body?.password) {
          throw new APIError("BAD_REQUEST", {
            code: "PASSWORD_REQUIRED",
            message: "Informe sua senha para excluir a conta.",
          });
        }
        if (ctx.path !== "/sign-up/email" && ctx.path !== "/reset-password") return;
        if (ctx.path === "/sign-up/email" && requireVerifiedEmail && !verificationAvailable) {
          throw new APIError("SERVICE_UNAVAILABLE", {
            code: "VERIFICATION_UNAVAILABLE",
            message: "O envio de confirmação está indisponível. Tente novamente mais tarde.",
          });
        }
        if (ctx.path === "/sign-up/email") {
          const details = registrationDetails(ctx.body);
          if ("error" in details) throw new APIError("BAD_REQUEST", details.error);
        }
        const password = ctx.path === "/sign-up/email" ? ctx.body?.password : ctx.body?.newPassword;
        if (!validNewPassword(password)) {
          throw new APIError("BAD_REQUEST", {
            code: "PASSWORD_POLICY",
            message: "Use pelo menos 8 caracteres, com uma letra e um número.",
          });
        }
      }),
    },
    ...(verificationAvailable ? {
      emailVerification: {
        autoSignInAfterVerification: false,
        expiresIn: verificationExpirySeconds,
        sendOnSignIn: false,
        sendOnSignUp: true,
        async sendVerificationEmail({ user, token, url }, request) {
          // New signups request their first email after choosing the free plan.
          if (request && new URL(request.url).pathname.endsWith("/sign-up/email") &&
            new URL(url).searchParams.get("callbackURL") === "/planos?cadastro=pendente") return;
          await sendVerificationEmail(user.email, token);
        },
      },
    } : {}),
    emailAndPassword: {
      enabled: true,
      minPasswordLength: 8,
      maxPasswordLength: 128,
      requireEmailVerification: requireVerifiedEmail,
      revokeSessionsOnPasswordReset: true,
      ...(emailAvailable ? {
        sendResetPassword: async ({ user, url }: { user: { email: string }; url: string }) => {
          await sendPasswordResetEmail(user.email, url);
        },
      } : {}),
    },
    plugins: [
      convex({
        authConfig,
        jwksRotateOnTokenGenerationError: true,
      }),
    ],
  });
}

export { createAuth };

// Expose availability only. Provider credentials stay on the server.
export const getLoginProviders = query({
  args: {},
  returns: v.object({ passwordReset: v.boolean(), verificationEmail: v.boolean() }),
  handler: async () => {
    return {
      passwordReset: authEmailConfigured(),
      verificationEmail: requireVerifiedEmail && authEmailConfigured() && Boolean(clientUrl),
    };
  },
});

export const getCurrentUser = query({
  args: {},
  handler: async (ctx) => {
    return await getAppUser(ctx);
  },
});
