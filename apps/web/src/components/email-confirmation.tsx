"use client";

import { useState } from "react";
import { authClient } from "@/lib/auth-client";
import AuthForm from "./auth-form";
import styles from "./auth-form.module.css";

type ConfirmedAccount = { email?: string; canContinue: boolean };

function readVerifiedEmail(token: string) {
  try {
    const encoded = token.split(".")[1].replaceAll("-", "+").replaceAll("_", "/");
    const bytes = Uint8Array.from(atob(encoded), (character) => character.charCodeAt(0));
    const { email }: { email?: unknown } = JSON.parse(new TextDecoder().decode(bytes));
    return typeof email === "string" ? email.toLowerCase() : undefined;
  } catch {
    return undefined;
  }
}

export default function EmailConfirmation({ token, previousCallback }: { token?: string; previousCallback: boolean }) {
  const [confirmed, setConfirmed] = useState<ConfirmedAccount>();
  const [showLogin, setShowLogin] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function verify() {
    if (!token || busy) return;
    setBusy(true);
    setError("");
    try {
      const result = await authClient.verifyEmail({ query: { token } });
      if (result.error || !result.data?.status) {
        setError("Não foi possível confirmar este link. Se ele expirou, entre para solicitar outro.");
        return;
      }

      // Use the address only after the server accepts the token. Access still requires a valid session.
      const email = readVerifiedEmail(token);
      const session = email
        ? await authClient.getSession({ query: { disableCookieCache: true } }).catch(() => null)
        : null;
      const user = session?.data?.user;
      setConfirmed({ email, canContinue: user?.emailVerified === true && user.email.toLowerCase() === email });
    } catch {
      setError("Não foi possível conectar. Confira sua internet e tente novamente.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="evolut-auth-screen">
      <section className="evolut-auth-card">
        {showLogin ? (
          <AuthForm mode="sign-in" initialEmail={confirmed?.email} />
        ) : (
          <div className={styles.formWrap}>
            <span className={styles.eyebrow}>SUA CONTA EVOLUT FIT</span>
            {confirmed ? (
              <>
                <div role="status">
                  <h1>Parabéns, seu cadastro foi concluído!</h1>
                  <p className={styles.intro}>
                    {confirmed.canContinue
                      ? "Seu e-mail foi confirmado. Tudo pronto para começar."
                      : "Seu e-mail foi confirmado. Entre com sua senha para ver as boas-vindas e começar."}
                  </p>
                </div>
                {confirmed.canContinue ? (
                  <a className={styles.primary} href="/">Continuar</a>
                ) : (
                  <button className={styles.primary} type="button" onClick={() => setShowLogin(true)}>Entrar e continuar</button>
                )}
              </>
            ) : (
              <>
                <h1>{previousCallback ? "Continue para o Evolut Fit" : "Confirme seu e-mail"}</h1>
                <p className={styles.intro}>
                  {token
                    ? "Se você solicitou este link, confirme o endereço usado na sua conta do Evolut Fit."
                    : previousCallback
                      ? "Entre com seu e-mail e sua senha para continuar."
                      : "Este link é inválido ou expirou. Entre para solicitar outro."}
                </p>
                {error && <p className={styles.error} role="alert">{error}</p>}
                {token && (
                  <button className={styles.primary} type="button" disabled={busy} onClick={() => void verify()}>
                    {busy ? "Confirmando…" : "Confirmar meu e-mail"}
                  </button>
                )}
                {(!token || error) && (
                  <p className={styles.switch}><button type="button" onClick={() => setShowLogin(true)}>Entrar</button></p>
                )}
              </>
            )}
          </div>
        )}
      </section>
    </main>
  );
}
