export const LAUNCH_PRICE_CENTS = 1490;
export const LAUNCH_MONTHS = 3;

export function addCalendarMonths(timestamp: number, months: number) {
  const date = new Date(timestamp);
  const day = date.getUTCDate();
  date.setUTCDate(1);
  date.setUTCMonth(date.getUTCMonth() + months);
  const last = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth() + 1, 0)).getUTCDate();
  date.setUTCDate(Math.min(day, last));
  return date.getTime();
}

export function safeAsaasUrl(value: unknown): value is string {
  if (typeof value !== "string") return false;
  try {
    const url = new URL(value);
    return (
      url.protocol === "https:" &&
      !url.username &&
      !url.password &&
      url.hostname === "sandbox.asaas.com" &&
      url.pathname === "/checkoutSession/show" &&
      /^[a-f0-9-]{36}$/i.test(url.searchParams.get("id") ?? "")
    );
  } catch {
    return false;
  }
}

export function equalToken(actual: string | null, expected: string | undefined) {
  if (!actual || !expected || expected.length < 32 || actual.length !== expected.length)
    return false;
  let diff = 0;
  for (let i = 0; i < expected.length; i++) diff |= actual.charCodeAt(i) ^ expected.charCodeAt(i);
  return diff === 0;
}

export function validPaidCheckout(checkout: unknown) {
  if (!checkout || typeof checkout !== "object") return false;
  const c = checkout as { status?: unknown; items?: unknown };
  if (c.status !== "PAID" || !Array.isArray(c.items) || c.items.length !== 1) return false;
  const item = c.items[0] as { quantity?: unknown; value?: unknown };
  return (
    item?.quantity === 1 &&
    typeof item.value === "number" &&
    Math.round(item.value * 100) === LAUNCH_PRICE_CENTS
  );
}
