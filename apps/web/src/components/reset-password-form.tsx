"use client";

import { useEffect, useState, type FormEvent } from "react";
import { authClient } from "@/lib/auth-client";
import styles from "./auth-form.module.css";

export default function ResetPasswordForm() {
  const [token, setToken] = useState<string | null>(null);
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [done, setDone] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const value = params.get("token");
    setToken(value);
    if (!value) setError("Este link é inválido ou expirou. Solicite outro na tela de login.");
    window.history.replaceState(null, "", window.location.pathname);
  }, []);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!token || busy) return;
    if (password.length < 8 || !/\p{L}/u.test(password) || !/\p{N}/u.test(password)) {
      setError("Use pelo menos 8 caracteres, com uma letra e um número.");
      return;
    }
    setBusy(true);
    setError("");
    try {
      const result = await authClient.resetPassword({ newPassword: password, token });
      if (result.error) setError("Não foi possível alterar a senha. O link pode ter expirado.");
      else { setDone(true); setToken(null); setPassword(""); }
    } catch {
      setError("Não foi possível conectar. Tente novamente.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="evolut-auth-screen">
      <div className="evolut-auth-brand"><span className="brand-mark" /><span className="brand-name">EVOLUT FIT</span></div>
      <section className="evolut-auth-card">
        <div className={styles.formWrap}>
          <span className={styles.eyebrow}>SUA CONTA EVOLUT FIT</span>
          <h1>Nova senha</h1>
          {done ? <p className={styles.intro} role="status">Senha alterada. Você já pode entrar.</p> : token && (
            <form className={styles.form} onSubmit={submit}>
              <p className={styles.intro}>Use pelo menos 8 caracteres, com uma letra e um número. Símbolos são opcionais.</p>
              <label className={styles.field}>Nova senha
                <input type="password" autoComplete="new-password" required minLength={8} maxLength={128} value={password} onChange={(e) => setPassword(e.target.value)} />
              </label>
              <button className={styles.primary} disabled={busy}>{busy ? "Aguarde…" : "Salvar senha"}</button>
            </form>
          )}
          {error && <p className={styles.error} role="alert">{error}</p>}
          <p className={styles.switch}><a href="/">Voltar ao login</a></p>
        </div>
      </section>
    </main>
  );
}
