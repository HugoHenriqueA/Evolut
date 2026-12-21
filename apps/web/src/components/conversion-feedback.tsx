"use client";

import { useState, type FormEvent } from "react";
import { useMutation } from "convex/react";
import { api } from "@app-mobile/backend/convex/_generated/api";
import { feedbackVisitorId } from "@/lib/conversion-analytics";
import { normalizePhone } from "@app-mobile/backend/convex/phone";

export const feedbackReasons = [
  ["price", "Preço ou planos"], ["trust", "Privacidade ou confiança"],
  ["time", "Falta de tempo"], ["features", "Faltou algum recurso"],
  ["error", "Erro ou dificuldade técnica"], ["other", "Outro motivo"],
] as const;
type Reason = typeof feedbackReasons[number][0];

export default function ConversionFeedback({ plans = false }: { plans?: boolean }) {
  const submit = useMutation(api.insights.submitFeedback);
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState<Reason | null>(null);
  const [status, setStatus] = useState("");
  const [busy, setBusy] = useState(false);
  const [contact, setContact] = useState(false);
  const [phone, setPhone] = useState("");
  const [preferred, setPreferred] = useState("");
  const [permission, setPermission] = useState(false);
  async function send(event: FormEvent) {
    event.preventDefault();
    if (!reason || busy) return;
    const preferredAt = preferred ? new Date(preferred + "-03:00").getTime() : undefined;
    if (contact && (!permission || !normalizePhone(phone) ||
        (preferredAt !== undefined && (!Number.isFinite(preferredAt) || preferredAt <= Date.now() || preferredAt > Date.now() + 90 * 86400000)))) {
      setStatus("Confira o telefone, a autorização e o horário escolhido.");
      return;
    }
    setBusy(true);
    try {
      const ok = await submit({ reason, visitorId: feedbackVisitorId(),
        ...(contact ? { contact: { phone, consent: true as const, ...(preferredAt !== undefined ? { preferredAt } : {}) } } : {}) });
      setStatus(ok ? "Obrigado pelo feedback!" : "Limite de respostas atingido. Tente mais tarde.");
      if (ok) { setOpen(false); setPhone(""); setPreferred(""); setPermission(false); setContact(false); setReason(null); }
    } catch { setStatus("Não foi possível enviar agora. Tente novamente."); }
    finally { setBusy(false); }
  }
  return <section style={{ marginTop: 14, fontSize: 13 }}>
    <button type="button" aria-expanded={open} onClick={() => { setOpen(!open); setStatus(""); }}>{plans ? "O que dificulta sua decisão de assinar?" : "Algo dificultou seu cadastro?"}</button>
    {open && <form onSubmit={send} style={{ marginTop: 10 }}>
      <fieldset><legend>Se quiser, conte o principal motivo</legend>
        {feedbackReasons.map(([value, label]) => <label key={value} style={{ display: "block", padding: "5px 0" }}>
          <input type="radio" name="feedback-reason" checked={reason === value} onChange={() => setReason(value)} /> {label}
        </label>)}
      </fieldset>
      <p>Resposta voluntária, sem nome ou e-mail.</p>
      <label style={{ display: "block", margin: "10px 0" }}>
        <input type="checkbox" checked={contact} onChange={e => setContact(e.target.checked)} /> Quero conversar com a equipe
      </label>
      {contact && <div style={{ display: "grid", gap: 8 }}>
        <label>Telefone com DDD
          <input type="tel" autoComplete="tel" value={phone} maxLength={30} required onChange={e => setPhone(e.target.value)} placeholder="(11) 99999-9999" />
        </label>
        <label>Horário preferido, se quiser (Brasília)
          <input type="datetime-local" value={preferred} onChange={e => setPreferred(e.target.value)} />
        </label>
        <label><input type="checkbox" checked={permission} onChange={e => setPermission(e.target.checked)} />
          Autorizo a equipe do Evolut Fit a me procurar por WhatsApp ou ligação sobre este feedback.
        </label>
      </div>}
      <button disabled={!reason || busy} type="submit">{busy ? "Enviando…" : "Enviar feedback"}</button>
    </form>}
    {status && <p role="status">{status}</p>}
  </section>;
}
