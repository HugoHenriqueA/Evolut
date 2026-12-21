// Brazilian numbers may be entered with DDD. International numbers must include + and country code.
export function normalizePhone(value: string): string | null {
  const raw = value.trim();
  if (!raw || raw.length > 40) return null;
  if (!/^[+\d\s().-]+$/.test(raw) || (raw.includes("+") && !raw.startsWith("+"))) return null;
  if (raw.slice(1).includes("+")) return null;
  const digits = raw.replace(/\D/g, "");
  if (!raw.startsWith("+") && /^[1-9]\d{9,10}$/.test(digits)) return `+55${digits}`;
  if (raw.startsWith("+") && /^[1-9]\d{7,14}$/.test(digits)) return `+${digits}`;
  return null;
}
