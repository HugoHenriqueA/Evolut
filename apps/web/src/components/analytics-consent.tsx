"use client";

import { useEffect, useState } from "react";
import { analyticsConsent, setAnalyticsConsent } from "@/lib/conversion-analytics";

export default function AnalyticsConsent({ settings = false }: { settings?: boolean }) {
  const [consent, setConsent] = useState<"yes" | "no" | null>(null);
  const [loaded, setLoaded] = useState(false);
  useEffect(() => {
    const update = () => { setConsent(analyticsConsent()); setLoaded(true); };
    update();
    window.addEventListener("evolut-analytics-consent", update);
    return () => window.removeEventListener("evolut-analytics-consent", update);
  }, []);
  function choose(value: "yes" | "no") { setAnalyticsConsent(value); setConsent(value); }
  if (!loaded || (!settings && consent !== null)) return null;
  return <section aria-label="Preferências de análise" style={{ marginTop: 16, padding: 14, border: "1px solid var(--auth-line)", borderRadius: 12 }}>
    <strong>Análise de uso</strong>
    <p style={{ fontSize: 13, lineHeight: 1.5 }}>Com sua autorização, usamos PostHog e Google Analytics para entender etapas de uso e melhorar o cadastro. Você pode mudar sua escolha na política de privacidade.</p>
    {settings && <p role="status">Preferência atual · {consent === "yes" ? "Autorizada" : consent === "no" ? "Recusada" : "Não definida"}</p>}
    <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
      <button type="button" onClick={() => choose("yes")} style={{ padding: "8px 14px", borderRadius: 9 }}>Aceitar análise</button>
      <button type="button" onClick={() => choose("no")} style={{ padding: "8px 14px", borderRadius: 9 }}>Recusar</button>
    </div>
  </section>;
}
