const LEGACY_KEYS = [
  "evolut_usuario",
  "evolut_agua",
  "evolut_hidratacao_v2",
  "evolut_treinos_historico",
  "evolut_mapanutri_lista_v2",
  "evolut_nutricao_v1",
] as const;

export type LegacyEvolutPayload = Partial<Record<(typeof LEGACY_KEYS)[number], unknown>>;

function parseLegacyValue(key: (typeof LEGACY_KEYS)[number], raw: string): unknown {
  if (key === "evolut_agua") {
    const amount = Number(raw);
    return Number.isFinite(amount) && amount >= 0 ? amount : null;
  }

  try {
    return JSON.parse(raw) as unknown;
  } catch {
    return null;
  }
}

function hash(value: string): string {
  let result = 2166136261;

  for (let index = 0; index < value.length; index += 1) {
    result = Math.imul(result ^ value.charCodeAt(index), 16777619);
  }

  return (result >>> 0).toString(16).padStart(8, "0");
}

export function readLegacyEvolutData(): {
  payload: LegacyEvolutPayload;
  importKey: string;
} | null {
  const payload: LegacyEvolutPayload = {};
  const fingerprint: string[] = [];

  for (const key of LEGACY_KEYS) {
    const raw = window.localStorage.getItem(key);
    if (raw === null) continue;

    const value = parseLegacyValue(key, raw);
    if (value === null) continue;

    payload[key] = value;
    fingerprint.push(`${key}:${raw}`);
  }

  if (fingerprint.length === 0) return null;

  return {
    payload,
    importKey: `legacy-v1-${hash(fingerprint.join("\n"))}`,
  };
}
