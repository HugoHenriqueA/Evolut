import { authComponent } from "./auth";

export async function isConversionAdmin(ctx: Parameters<typeof authComponent.safeGetAuthUser>[0]) {
  // Exactly one configured, verified address. An empty or multi-address value denies access.
  const email = process.env.CONVERSION_ADMIN_EMAILS?.trim().toLowerCase();
  if (!email || email.includes(",")) return false;
  const user = await authComponent.safeGetAuthUser(ctx);
  return Boolean(user?.emailVerified && user.email.trim().toLowerCase() === email);
}
