"use client";

import { useState, type FormEvent } from "react";
import { ArrowRight, Check, Fingerprint, ShieldCheck, UserRound } from "lucide-react";
import { useMutation } from "convex/react";
import { api } from "@app-mobile/backend/convex/_generated/api";
import { normalizePhone } from "@app-mobile/backend/convex/phone";
import { trackConversion } from "@/lib/conversion-analytics";
import "./member-experience.css";

export type Gender = "male" | "female" | "nonbinary" | "other" | "undisclosed" | "genderfluid" | "agender";
type PrimaryGender = "male" | "female" | "other" | "undisclosed";
type OtherGender = "nonbinary" | "genderfluid" | "agender" | "other";
export type MemberIdentityData = { fullName: string; displayName: string; gender: Gender; genderDescription?: string; phone?: string };

const genders: Array<{ value: PrimaryGender; label: string }> = [
  { value: "male", label: "Masculino" },
  { value: "female", label: "Feminino" },
  { value: "other", label: "Outro" },
  { value: "undisclosed", label: "Prefiro não informar" },
];
const otherGenders: Array<{ value: OtherGender; label: string }> = [
  { value: "nonbinary", label: "Não binário" },
  { value: "genderfluid", label: "Gênero fluido" },
  { value: "agender", label: "Agênero" },
  { value: "other", label: "Outra identidade" },
];
const isOther = (value?: Gender | null): value is OtherGender =>
  value === "nonbinary" || value === "genderfluid" || value === "agender" || value === "other";

export default function MemberIdentity({ initial, suggestedName = "", onDone }: {
  initial?: MemberIdentityData | null;
  suggestedName?: string;
  onDone: () => void;
}) {
  const save = useMutation(api.evolut.saveMemberIdentity);
  const [fullName, setFullName] = useState(initial?.fullName ?? suggestedName);
  const [displayName, setDisplayName] = useState(initial?.displayName ?? "");
  const [phone, setPhone] = useState(initial?.phone ?? "");
  const [primary, setPrimary] = useState<PrimaryGender | null>(() => {
    const value = initial?.gender;
    if (isOther(value)) return "other";
    return value === "male" || value === "female" || value === "undisclosed" ? value : null;
  });
  const [detail, setDetail] = useState<OtherGender | null>(isOther(initial?.gender) ? initial.gender : null);
  const [description, setDescription] = useState(initial?.genderDescription ?? "");
  const gender = primary === "other" ? detail : primary;
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const validName = fullName.trim().length >= 2 && /\p{L}/u.test(fullName);
  const validDisplay = !displayName.trim() || /\p{L}/u.test(displayName);
  const validPhone = !phone.trim() || Boolean(normalizePhone(phone));

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!validName || !validDisplay || !validPhone || !gender || busy) return;
    setBusy(true);
    setError("");
    try {
      await save({ fullName, displayName, gender, phone: phone.trim() ? normalizePhone(phone)! : "",
        ...(gender === "other" ? { genderDescription: description } : {}) });
      if (!initial) trackConversion("onboarding_completed");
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
        <label className="ev-identity-field">
          <span>Telefone <small>Opcional</small></span>
          <input type="tel" autoComplete="tel" inputMode="tel" maxLength={30} value={phone}
            aria-invalid={!validPhone || undefined} onChange={e => setPhone(e.target.value)} placeholder="(11) 99999-9999" />
          <small>Inclua o DDD. O telefone fica no seu perfil e não é usado para marketing.</small>
          {!validPhone && <small role="alert">Informe um telefone válido com DDD ou código do país.</small>}
        </label>
        <fieldset className="ev-gender-field">
          <legend>Como você identifica seu gênero? <small>Obrigatório</small></legend>
          <div className="ev-gender-options">
            {genders.map(option => (
              <label key={option.value} className="ev-gender-pill">
                <input type="radio" name="gender" required value={option.value} checked={primary === option.value}
                  onChange={() => setPrimary(option.value)} />
                <span aria-hidden="true" className="ev-gender-indicator">{primary === option.value && <Check size={13} />}</span>
                {option.label}
              </label>
            ))}
          </div>
        </fieldset>
        {primary === "other" && <fieldset className="ev-gender-field ev-gender-details">
          <legend>Qual opção representa você?</legend>
          <div className="ev-gender-options">
            {otherGenders.map(option => <label key={option.value} className="ev-gender-pill">
              <input type="radio" name="gender-detail" required value={option.value} checked={detail === option.value}
                onChange={() => setDetail(option.value)} />
              <span aria-hidden="true" className="ev-gender-indicator">{detail === option.value && <Check size={13} />}</span>
              {option.label}
            </label>)}
          </div>
          {detail === "other" && <label className="ev-identity-field">
            <span>Como você se identifica? <small>Opcional</small></span>
            <input value={description} maxLength={80} onChange={e => setDescription(e.target.value)} placeholder="Descreva se quiser" />
          </label>}
        </fieldset>}
        <p className="ev-identity-privacy"><ShieldCheck size={17} /> Você pode escolher “Prefiro não informar” e alterar essa escolha depois.</p>
        {error && <p role="alert" className="ev-experience-error">{error}</p>}
        <button className="ev-experience-primary" disabled={!validName || !validDisplay || !validPhone || !gender || busy}>
          {busy ? "Salvando…" : "Salvar e continuar"} <ArrowRight size={19} />
        </button>
      </form>
    </section>
  );
}
