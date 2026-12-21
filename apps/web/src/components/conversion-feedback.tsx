"use client";

import { useState, type FormEvent } from "react";
import { useMutation } from "convex/react";
import { api } from "@app-mobile/backend/convex/_generated/api";
import { feedbackVisitorId } from "@/lib/conversion-analytics";

export const feedbackReasons = [
  ["price", "Preço ou planos"], ["trust", "Privacidade ou confiança"],
  ["time", "Falta de tempo"], ["features", "Faltou algum recurso"],
  ["error", "Erro ou dificuldade técnica"], ["other", "Outro motivo"],
] as const;
type Reason = typeof feedbackReasons[number][0];

export default function ConversionFeedback() {
  const submit = useMutation(api.insights.submitFeedback);
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState<Reason | null>(null);
  const [status, setStatus] = useState("");
  const [busy, setBusy] = useState(false);
  async function send(event: FormEvent) {
    event.preventDefault();
    if (!reason || busy) return;
    setBusy(true);
    try {
      const ok = await submit({ reason, visitorId: feedbackVisitorId() });
      setStatus(ok ? "Obrigado pelo feedback!" : "Limite de respostas atingido. Tente mais tarde.");
      if (ok) setOpen(false);
    } catch { setStatus("Não foi possível enviar agora. Tente novamente."); }
    finally { setBusy(false); }
  }
  return <section style={{ marginTop: 14, fontSize: 13 }}>
    <button type="button" aria-expanded={open} onClick={() => { setOpen(!open); setStatus(""); }}>Algo dificultou seu cadastro?</button>
    {open && <form onSubmit={send} style={{ marginTop: 10 }}>
      <fieldset><legend>Se quiser, conte o principal motivo</legend>
        {feedbackReasons.map(([value, label]) => <label key={value} style={{ display: "block", padding: "5px 0" }}>
          <input type="radio" name="feedback-reason" checked={reason === value} onChange={() => setReason(value)} /> {label}
        </label>)}
      </fieldset>
      <p>Resposta voluntária, sem nome ou e-mail.</p>
      <button disabled={!reason || busy} type="submit">{busy ? "Enviando…" : "Enviar feedback"}</button>
    </form>}
    {status && <p role="status">{status}</p>}
  </section>;
}
