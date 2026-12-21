export const termsVersion = "2026-12-21";
export const termsPath = "/termos" as const;

export function mobilePhoneDigits(value: string) {
  const digits = value.replace(/\D/g, "");
  return digits.length === 13 && digits.startsWith("55") ? digits.slice(2) : digits;
}

export function isBrazilianMobile(value: unknown): value is string {
  return typeof value === "string" && /^[1-9]\d9\d{8}$/.test(value);
}

export function formatMobilePhone(value: string) {
  const digits = mobilePhoneDigits(value).slice(0, 11);
  if (!digits) return "";
  if (digits.length === 1) return "(" + digits;
  const area = "(" + digits.slice(0, 2) + ")";
  const number = digits.slice(2);
  return area + (number ? " " + number.slice(0, 5) + (number.length > 5 ? "-" + number.slice(5) : "") : "");
}

export function registrationDetails(body: Record<string, unknown> | null | undefined) {
  if (!isBrazilianMobile(body?.mobilePhone)) {
    return { error: { code: "MOBILE_PHONE_REQUIRED", message: "Informe um celular brasileiro com DDD e nove dígitos." } } as const;
  }
  if (body.acceptedTerms !== true || body.termsVersion !== termsVersion) {
    return { error: { code: "TERMS_ACCEPTANCE_REQUIRED", message: "Confirme que leu e aceita os Termos e Condições de Uso." } } as const;
  }
  return { mobilePhone: body.mobilePhone, termsVersion } as const;
}
