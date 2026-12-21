"use client";

import { useEffect, useState } from "react";
import { useMutation } from "convex/react";
import { MessageCircle, X } from "lucide-react";
import { api } from "@app-mobile/backend/convex/_generated/api";
import { feedbackPromptDue, type PromptState } from "@/lib/feedback-schedule";
import styles from "./product-feedback.module.css";

const key = "evolut_feedback_prompt_v1";
function read(): PromptState {
  try {
    const raw = JSON.parse(localStorage.getItem(key) || "null") as PromptState | null;
    if (raw && Number.isFinite(raw.first) && Array.isArray(raw.shown) && typeof raw.disabled === "boolean") return raw;
  } catch { /* Storage may be unavailable. */ }
  return { first: Date.now(), shown: [], disabled: false };
}
function write(state: PromptState) {
  try { localStorage.setItem(key, JSON.stringify(state)); } catch { /* Optional preference. */ }
}

export function FeedbackComposer({ onDone }: { onDone?: () => void }) {
  const send = useMutation(api.product.sendFeedback);
  const [message, setMessage] = useState("");
  const [identify, setIdentify] = useState(false);
  const [status, setStatus] = useState("");
  const [busy, setBusy] = useState(false);
  async function submit() {
    if (!message.trim() || busy) return;
    setBusy(true);
    try {
      const ok = await send({ message, identify });
      if (ok) { setMessage(""); setIdentify(false); setStatus("Obrigado pela ideia!"); onDone?.(); }
      else setStatus("Não foi possível enviar agora. Tente novamente mais tarde.");
    } catch { setStatus("Não foi possível enviar. Tente novamente."); }
    finally { setBusy(false); }
  }
  return <form className={styles.form} onSubmit={e => { e.preventDefault(); void submit(); }}>
    <label>O que podemos melhorar?
      <textarea value={message} onChange={e => setMessage(e.target.value)} maxLength={500} required rows={3}
        placeholder="Conte uma ideia ou dificuldade, sem incluir dados de saúde." />
    </label>
    <label><input type="checkbox" checked={identify} onChange={e => setIdentify(e.target.checked)} /> Mostrar meu e-mail à equipe para conversar sobre a ideia</label>
    <button type="submit" disabled={!message.trim() || busy}>{busy ? "Enviando…" : "Enviar ideia"}</button>
    {status && <span role="status">{status}</span>}
  </form>;
}

export function FeedbackPrompt() {
  const [visible, setVisible] = useState(false);
  const [compose, setCompose] = useState(false);
  useEffect(() => {
    const timer = window.setTimeout(() => {
      const state = read();
      const now = Date.now();
      state.shown = state.shown.filter(t => Number.isFinite(t) && t > now - 7 * 86400000);
      if (feedbackPromptDue(state, now)) {
        state.shown.push(now);
        write(state);
        setVisible(true);
      } else write(state);
    }, 1800);
    return () => window.clearTimeout(timer);
  }, []);
  function disable() { const state = read(); state.disabled = true; write(state); setVisible(false); }
  if (!visible) return null;
  return <aside className={styles.prompt} aria-label="Convite de feedback">
    <button className={styles.close} type="button" aria-label="Fechar convite" onClick={() => setVisible(false)}><X size={17} /></button>
    <span className={styles.icon}><MessageCircle size={19} /></span>
    <strong>Algo poderia funcionar melhor?</strong>
    <p>Sua ideia pode ajudar a melhorar o Evolut.</p>
    {compose ? <FeedbackComposer onDone={() => setVisible(false)} /> : <div className={styles.actions}>
      <button type="button" onClick={() => setCompose(true)}>Compartilhar ideia</button>
      <button type="button" onClick={() => setVisible(false)}>Agora não</button>
    </div>}
    <button className={styles.dismiss} type="button" onClick={disable}>Não mostrar mais</button>
  </aside>;
}

export function FeedbackSettings() {
  const [open, setOpen] = useState(false);
  const [enabled, setEnabled] = useState(true);
  useEffect(() => { setEnabled(!read().disabled); }, []);
  return <section className={styles.settings}>
    <label><input type="checkbox" checked={enabled} onChange={e => {
      const state = read(); state.disabled = !e.target.checked; write(state); setEnabled(e.target.checked);
    }} /> Receber convites ocasionais de feedback</label>
    <button type="button" onClick={() => setOpen(!open)} aria-expanded={open}>Enviar uma ideia</button>
    {open && <FeedbackComposer />}
  </section>;
}
