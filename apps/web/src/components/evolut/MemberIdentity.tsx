"use client";

import { useState, type FormEvent } from "react";
import { ArrowRight, Check, Fingerprint, ShieldCheck, UserRound } from "lucide-react";
import { useMutation } from "convex/react";
import { api } from "@app-mobile/backend/convex/_generated/api";
import "./member-experience.css";

export type Gender = "male" | "female" | "nonbinary" | "other" | "undisclosed";
export type MemberIdentityData = { fullName: string; displayName: string; gender: Gender };

const genders: Array<{ value: Gender; label: string }> = [
  { value: "male", label: "Masculino" },
  { value: "female", label: "Feminino" },
  { value: "nonbinary", label: "Não binário" },
  { value: "other", label: "Outro" },
  { value: "undisclosed", label: "Prefiro não informar" },
];

export default function MemberIdentity({ initial, suggestedName = "", onDone }: {
  initial?: MemberIdentityData | null;
  suggestedName?: string;
  onDone: () => void;
}) {
  const save = useMutation(api.evolut.saveMemberIdentity);
  const [fullName, setFullName] = useState(initial?.fullName ?? suggestedName);
  const [displayName, setDisplayName] = useState(initial?.displayName ?? "");
  const [gender, setGender] = useState<Gender | null>(initial?.gender ?? null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const validName = fullName.trim().length >= 2 && /\p{L}/u.test(fullName);
  const validDisplay = !displayName.trim() || /\p{L}/u.test(displayName);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!validName || !validDisplay || !gender || busy) return;
    setBusy(true);
    setError("");
    try {
      await save({ fullName, displayName, gender });
      onDone();
    } catch {
      setError("Não foi possível salvar seu perfil. Tente novamente.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="ev-identity" aria-labelledby="ev-identity-title">
      <div className="ev-identity-art" aria-hidden="true"><Fingerprint size={32} /></div>
      <div className="ev-experience-eyebrow">SEU PERFIL · IDENTIDADE</div>
      <h1 id="ev-identity-title">Vamos conhecer você</h1>
      <p className="ev-experience-intro">Seu espaço no Evolut Fit começa com uma apresentação.</p>
      <form onSubmit={submit}>
        <label className="ev-identity-field">
          <span><UserRound size={17} /> Seu nome completo <small>Obrigatório</small></span>
          <input autoComplete="name" required minLength={2} maxLength={100} value={fullName}
            onChange={e => setFullName(e.target.value)} placeholder="Digite seu nome" />
        </label>
        <label className="ev-identity-field">
          <span>Como devemos chamar você? <small>Opcional</small></span>
          <input autoComplete="nickname" maxLength={60} value={displayName}
            onChange={e => setDisplayName(e.target.value)} placeholder={fullName.trim().split(/\s+/)[0] || "Nome de preferência"} />
        </label>
        <fieldset className="ev-gender-field">
          <legend>Como você identifica seu gênero? <small>Obrigatório</small></legend>
          <div className="ev-gender-options">
            {genders.map(option => (
              <label key={option.value} className="ev-gender-pill">
                <input type="radio" name="gender" required value={option.value} checked={gender === option.value}
                  onChange={() => setGender(option.value)} />
                <span aria-hidden="true" className="ev-gender-indicator">{gender === option.value && <Check size={13} />}</span>
                {option.label}
              </label>
            ))}
          </div>
        </fieldset>
        <p className="ev-identity-privacy"><ShieldCheck size={17} /> Você pode escolher “Prefiro não informar” e alterar essa escolha depois.</p>
        {error && <p role="alert" className="ev-experience-error">{error}</p>}
        <button className="ev-experience-primary" disabled={!validName || !validDisplay || !gender || busy}>
          {busy ? "Salvando…" : "Salvar e continuar"} <ArrowRight size={19} />
        </button>
      </form>
    </section>
  );
}
