"use client";

import { useRouter } from "next/navigation";
import { useQuery } from "convex/react";
import { useEffect, useState, type FormEvent } from "react";
import { api } from "@app-mobile/backend/convex/_generated/api";
import { authClient } from "@/lib/auth-client";
import styles from "./auth-form.module.css";

type Props = {
  mode: "sign-in" | "sign-up";
  onSwitch: () => void;
};

const providers = [
  { id: "google", label: "Google" },
  { id: "facebook", label: "Facebook" },
  { id: "apple", label: "Apple" },
] as const;

function authError(message?: string, code?: string) {
  const detail = `${code ?? ""} ${message ?? ""}`.toLowerCase();
  if (detail.includes("origin")) return "Este endereço ainda não está autorizado a entrar. Avise o suporte do Evolut.";
  if (detail.includes("already") || detail.includes("exists")) return "Já existe uma conta com este e-mail. Tente entrar.";
  if (detail.includes("invalid") || detail.includes("credential") || detail.includes("password")) {
    return "Confira o e-mail e a senha. Se ainda não tem conta, crie uma abaixo.";
  }
  return "Não foi possível continuar. Tente novamente em instantes.";
}

export default function AuthForm({ mode, onSwitch }: Props) {
  const router = useRouter();
  const available = useQuery(api.auth.getLoginProviders);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [visible, setVisible] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const isSignUp = mode === "sign-up";

  useEffect(() => {
    if (new URLSearchParams(window.location.search).has("login_error")) {
      setError("Não foi possível entrar pela plataforma escolhida. Tente novamente ou use seu e-mail.");
    }
  }, []);

  async function socialSignIn(provider: (typeof providers)[number]["id"]) {
    if (busy || !available?.[provider]) return;
    setBusy(true);
    setError("");
    try {
      const result = await authClient.signIn.social({
        provider,
        callbackURL: "/",
        errorCallbackURL: "/?login_error=oauth",
      });
      if (result.error) setError("Não foi possível abrir esse login. Tente novamente ou use seu e-mail.");
    } catch {
      setError("Não foi possível conectar à plataforma escolhida.");
    } finally {
      setBusy(false);
    }
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    setBusy(true);
    setError("");
    try {
      const credentials = { email: email.trim(), password };
      const result = isSignUp
        ? await authClient.signUp.email({ ...credentials, name: name.trim() })
        : await authClient.signIn.email(credentials);
      if (result.error) {
        setError(authError(result.error.message, result.error.code));
        return;
      }
      router.replace("/");
      router.refresh();
    } catch {
      setError("Não foi possível conectar. Confira sua internet e tente novamente.");
    } finally {
      setBusy(false);
    }
  }

  function switchMode() {
    setError("");
    setPassword("");
    setVisible(false);
    onSwitch();
  }

  return (
    <div className={styles.formWrap}>
      <span className={styles.eyebrow}>SUA CONTA EVOLUT</span>
      <h1>{isSignUp ? "Crie sua conta" : "Entre no Evolut"}</h1>
      <p className={styles.intro}>
        {isSignUp ? "Comece a acompanhar sua evolução em um só lugar." : "Acesse seus registros e continue sua jornada."}
      </p>
      <div className={styles.social} aria-label="Entrar ou criar conta com outra plataforma">
        {providers.map(({ id, label }) => (
          <button key={id} type="button" disabled={busy || !available?.[id]} onClick={() => void socialSignIn(id)}>
            Continuar com {label}
            {available && !available[id] && <small>Em configuração</small>}
          </button>
        ))}
      </div>
      <div className={styles.divider}><span>ou use seu e-mail</span></div>
      <form onSubmit={submit} className={styles.form}>
        {isSignUp && (
          <label className={styles.field}>
            Seu nome
            <input autoComplete="name" required minLength={2} value={name} onChange={(e) => setName(e.target.value)} placeholder="Como podemos chamar você?" />
          </label>
        )}
        <label className={styles.field}>
          E-mail
          <input type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="voce@email.com" />
        </label>
        <label className={styles.field}>
          Senha
          <span className={styles.password}>
            <input type={visible ? "text" : "password"} autoComplete={isSignUp ? "new-password" : "current-password"} required minLength={8} value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Mínimo de 8 caracteres" />
            <button type="button" onClick={() => setVisible(!visible)} aria-label={visible ? "Ocultar senha" : "Mostrar senha"}>
              {visible ? "Ocultar" : "Mostrar"}
            </button>
          </span>
        </label>
        {error && <p className={styles.error} role="alert">{error}</p>}
        <button className={styles.primary} type="submit" disabled={busy}>
          {busy ? "Aguarde…" : isSignUp ? "Criar minha conta" : "Entrar"}
        </button>
      </form>
      <p className={styles.switch}>
        {isSignUp ? "Já tem conta? " : "Ainda não tem conta? "}
        <button type="button" onClick={switchMode} disabled={busy}>
          {isSignUp ? "Entrar" : "Criar conta"}
        </button>
      </p>
      <p className={styles.note}>Use uma senha criada para o Evolut. Seu Gmail pode ser usado como e-mail.</p>
    </div>
  );
}
