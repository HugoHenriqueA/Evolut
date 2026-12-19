"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import { authClient } from "@/lib/auth-client";
import styles from "@/components/auth-form.module.css";

export default function ExcluirContaPage() {
  const { data: session, isPending } = authClient.useSession();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [deleted, setDeleted] = useState(false);
  const [error, setError] = useState("");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    setBusy(true);
    setError("");
    const deleting = Boolean(session);
    try {
      if (deleting) {
        const result = await authClient.deleteUser({ password });
        if (result.error) {
          setError(
            result.error.code === "INVALID_PASSWORD"
              ? "Senha incorreta. Confira e tente novamente."
              : "Não foi possível excluir a conta. Entre novamente e tente de novo.",
          );
          return;
        }
        setDeleted(true);
      } else {
        const result = await authClient.signIn.email({ email: email.trim(), password });
        if (result.error) {
          setError(
            result.error.code === "EMAIL_NOT_VERIFIED"
              ? "Confirme seu e-mail para entrar ou consulte o contato na política de privacidade."
              : "Não foi possível entrar. Confira o e-mail e a senha.",
          );
        }
      }
    } catch {
      setError("Não foi possível conectar. Tente novamente.");
    } finally {
      setPassword("");
      setBusy(false);
    }
  }

  return (
    <main className="evolut-auth-screen">
      <section className="evolut-auth-card" aria-labelledby="delete-title">
        <div className={styles.formWrap}>
          <h1 id="delete-title">Excluir conta do Evolut Fit</h1>
          {deleted ? (
            <p role="status">Sua conta foi encerrada. Seus registros estão sendo excluídos.</p>
          ) : (
            <>
              <p>
                Ao confirmar, você encerra sua conta e inicia a exclusão dos registros de perfil,
                treinos, peso, alimentação, hidratação, preferências, passos e percursos. Essa ação
                é definitiva.
              </p>
              {isPending ? (
                <p role="status">Verificando sessão…</p>
              ) : (
                <form className={styles.form} onSubmit={submit}>
                  {session ? (
                    <p>
                      Conta: <strong>{session.user.email}</strong>. Informe sua senha para
                      confirmar.
                    </p>
                  ) : (
                    <label className={styles.field}>
                      E-mail da conta
                      <input
                        type="email"
                        autoComplete="email"
                        value={email}
                        onChange={(event) => setEmail(event.target.value)}
                        required
                      />
                    </label>
                  )}
                  <label className={styles.field}>
                    Senha
                    <input
                      type="password"
                      autoComplete="current-password"
                      value={password}
                      onChange={(event) => setPassword(event.target.value)}
                      maxLength={128}
                      required
                    />
                  </label>
                  <button className={styles.primary} disabled={busy}>
                    {busy
                      ? "Aguarde…"
                      : session
                        ? "Confirmar exclusão definitiva"
                        : "Entrar para continuar"}
                  </button>
                </form>
              )}
              {error && (
                <p className={styles.error} role="alert">
                  {error}
                </p>
              )}
            </>
          )}
          <p>
            Se você perdeu acesso à conta, solicite a exclusão pelo{" "}
            <a href="mailto:privacidade@evolutvida.fit">canal de privacidade</a>.
          </p>
          <p className={styles.switch}>
            <Link href="/">Voltar ao Evolut Fit</Link>
          </p>
          <p className={styles.switch}>
            <Link href="/privacidade">Política de privacidade</Link>
          </p>
        </div>
      </section>
    </main>
  );
}
