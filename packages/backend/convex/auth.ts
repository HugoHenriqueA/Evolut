import { createClient, type GenericCtx } from "@convex-dev/better-auth";
import { convex } from "@convex-dev/better-auth/plugins";
import { components } from "./_generated/api";
import type { DataModel } from "./_generated/dataModel";
import { query } from "./_generated/server";
import { betterAuth } from "better-auth/minimal";
import { APIError, createAuthMiddleware } from "better-auth/api";
import authConfig from "./auth.config";

const siteUrl = process.env.SITE_URL!;
const clientUrl = process.env.CLIENT_URL;
const trustedOrigins = [
  ...(process.env.NODE_ENV === "production" ? [] : ["http://localhost:3001"]),
  ...(clientUrl ? [new URL(clientUrl).origin] : []),
  ...(process.env.DEV_CLIENT_ORIGINS?.split(",").map((url) => new URL(url.trim()).origin) ?? []),
  ...(process.env.APPLE_CLIENT_ID && process.env.APPLE_CLIENT_SECRET ? ["https://appleid.apple.com"] : []),
];

function socialProviders() {
  const googleId = process.env.GOOGLE_CLIENT_ID;
  const googleSecret = process.env.GOOGLE_CLIENT_SECRET;
  const facebookId = process.env.FACEBOOK_CLIENT_ID;
  const facebookSecret = process.env.FACEBOOK_CLIENT_SECRET;
  const appleId = process.env.APPLE_CLIENT_ID;
  const appleSecret = process.env.APPLE_CLIENT_SECRET;
  return {
    ...(googleId && googleSecret ? { google: { clientId: googleId, clientSecret: googleSecret } } : {}),
    ...(facebookId && facebookSecret ? { facebook: { clientId: facebookId, clientSecret: facebookSecret } } : {}),
    ...(appleId && appleSecret ? { apple: { clientId: appleId, clientSecret: appleSecret } } : {}),
  };
}

function passwordResetConfigured() {
  return Boolean(
    (process.env.RESEND_API_KEY && process.env.AUTH_EMAIL_FROM) ||
    (process.env.BREVO_API_KEY && process.env.BREVO_SENDER_EMAIL),
  );
}

async function sendPasswordResetEmail(email: string, url: string) {
  const subject = "Recupere sua senha do Evolut Vida";
  const content = `Para criar uma nova senha do Evolut Vida, abra este link de uso único: ${url}\nSe você não pediu esta alteração, ignore esta mensagem.`;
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
          sender: { name: "Evolut Vida", email: process.env.BREVO_SENDER_EMAIL },
          to: [{ email }], subject, textContent: content,
        }),
      });
  if (!response.ok) throw new Error("Não foi possível enviar o e-mail de recuperação.");
}

function validNewPassword(password: unknown) {
  return typeof password === "string" && password.length >= 8 && password.length <= 128 &&
    /\p{L}/u.test(password) && /\p{N}/u.test(password);
}

export const authComponent = createClient<DataModel>(components.betterAuth);

function createAuth(ctx: GenericCtx<DataModel>) {
  return betterAuth({
    baseURL: siteUrl,
    trustedOrigins,
    database: authComponent.adapter(ctx),
    socialProviders: socialProviders(),
    hooks: {
      before: createAuthMiddleware(async (ctx) => {
        if (ctx.path !== "/sign-up/email" && ctx.path !== "/reset-password") return;
        const password = ctx.path === "/sign-up/email" ? ctx.body?.password : ctx.body?.newPassword;
        if (!validNewPassword(password)) {
          throw new APIError("BAD_REQUEST", {
            code: "PASSWORD_POLICY",
            message: "Use pelo menos 8 caracteres, com uma letra e um número.",
          });
        }
      }),
    },
    emailAndPassword: {
      enabled: true,
      minPasswordLength: 8,
      maxPasswordLength: 128,
      requireEmailVerification: false,
      revokeSessionsOnPasswordReset: true,
      ...(passwordResetConfigured() ? {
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
  handler: async () => {
    const configured = socialProviders();
    return {
      google: "google" in configured,
      facebook: "facebook" in configured,
      apple: "apple" in configured,
      passwordReset: passwordResetConfigured(),
    };
  },
});

export const getCurrentUser = query({
  args: {},
  handler: async (ctx) => {
    return await authComponent.safeGetAuthUser(ctx);
  },
});
