"use client";

import { useState } from "react";
import Link from "next/link";
import { useMutation } from "convex/react";
import { api } from "@app-mobile/backend/convex/_generated/api";
import { TERMS_VERSION } from "@app-mobile/backend/convex/terms-version";
import { authClient } from "@/lib/auth-client";
import styles from "./auth-form.module.css";

export default function TermsGate() {
  const accept = useMutation(api.terms.accept);
  const [agreed, setAgreed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  async function submit() {
    if (!agreed || busy) return;
    setBusy(true);
    try { await accept({ version: TERMS_VERSION, agreed: true }); }
    catch { setError("Não foi possível registrar o aceite. Tente novamente."); }
    finally { setBusy(false); }
  }
  async function signOut() {
    try {
      const result = await authClient.signOut();
      if (result.error) throw new Error("signout");
      window.location.replace("/");
    } catch { setError("Não foi possível sair. Tente novamente."); }
  }
  return <main className="evolut-auth-screen"><section className="evolut-auth-card">
    <div className={styles.formWrap}>
      <span className={styles.eyebrow}>EVOLUT FIT · ÚLTIMA ETAPA</span>
      <h1>Termos de uso</h1>
      <p className={styles.intro}>Leia os termos para continuar usando sua conta.</p>
      <form className={styles.form} onSubmit={e => { e.preventDefault(); void submit(); }}>
        <label><input type="checkbox" required checked={agreed} onChange={e => setAgreed(e.target.checked)} /> Li e aceito os <a href="/termos" target="_blank" rel="noreferrer">Termos de uso</a>.</label>
        <p className={styles.note}>Veja também a <Link href="/privacidade" target="_blank" rel="noreferrer">Política de privacidade</Link>.</p>
        {error && <p role="alert">{error}</p>}
        <button className={styles.primary} disabled={!agreed || busy}>{busy ? "Salvando…" : "Aceitar e continuar"}</button>
      </form>
      <p className={styles.switch}><button type="button" onClick={() => void signOut()}>Sair da conta</button></p>
      <p className={styles.note}><Link href="/excluir-conta">Excluir conta</Link></p>
    </div>
  </section></main>;
}
