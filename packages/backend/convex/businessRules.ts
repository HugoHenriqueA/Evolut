export function matchesSecret(actual: string | null, expected: string | undefined) {
  if (!actual || !expected || expected.length < 32 || actual.length !== expected.length) return false;
  let difference = 0;
  for (let i = 0; i < expected.length; i++) difference |= actual.charCodeAt(i) ^ expected.charCodeAt(i);
  return difference === 0;
}

export function moneyToCents(value: unknown): number | null {
  if (typeof value !== "number" || !Number.isFinite(value) || value < 0 || value > 1000000) return null;
  const rounded = Math.round(value * 100);
  return Math.abs(value * 100 - rounded) < 0.00001 ? rounded : null;
}

export function projectFromReference(reference: unknown): string | null {
  if (typeof reference !== "string") return null;
  return /^business:([a-z0-9-]{1,60}):[a-zA-Z0-9_-]{1,100}$/.exec(reference)?.[1] ?? null;
}
