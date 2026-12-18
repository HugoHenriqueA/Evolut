"use client";

import { useRouter } from "next/navigation";
import { useQuery } from "convex/react";
import { useEffect, useState, type FormEvent } from "react";
import { api } from "@app-mobile/backend/convex/_generated/api";
import { authClient } from "@/lib/auth-client";
import { ProviderIcon } from "./provider-icon";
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
  if (detail.includes("invalid") || detail.includes("credential")) {
    return "E-mail ou senha incorretos. Confira os dados ou recupere sua senha.";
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
  const [recovering, setRecovering] = useState(false);
  const [notice, setNotice] = useState("");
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
    if (isSignUp && (!/\p{L}/u.test(password) || !/\p{N}/u.test(password))) {
      setError("Use pelo menos 8 caracteres, com uma letra e um número. Símbolos são opcionais.");
      setBusy(false);
      return;
    }
    try {
      const credentials = { email: email.trim().toLowerCase(), password };
      let result = isSignUp
        ? await authClient.signUp.email({ ...credentials, name: name.trim() })
        : await authClient.signIn.email(credentials);
      if (isSignUp && result.error && /already|exists/i.test(`${result.error.code} ${result.error.message}`)) {
        result = await authClient.signIn.email(credentials);
        if (result.error) {
          setError("");
          setNotice("Se você já tem uma conta, entre com a senha usada antes ou solicite um link para redefini-la.");
          setPassword("");
          setVisible(false);
          setRecovering(true);
          return;
        }
      }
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
    setNotice("");
    setPassword("");
    setVisible(false);
    onSwitch();
  }

  function openRecovery() {
    setError("");
    setNotice("");
    setPassword("");
    setVisible(false);
    setRecovering(true);
  }

  function closeRecovery() {
    setRecovering(false);
    setError("");
    setNotice("");
    if (isSignUp) onSwitch();
  }

  async function requestRecovery(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy || !available?.passwordReset) return;
    setBusy(true);
    setError("");
    setNotice("");
    try {
      const result = await authClient.requestPasswordReset({
        email: email.trim().toLowerCase(),
        redirectTo: `${window.location.origin}/reset-password`,
      });
      if (result.error) setError("Não foi possível solicitar a recuperação. Tente novamente.");
      else setNotice("Se houver uma conta com esse e-mail, você receberá um link para criar outra senha.");
    } catch {
      setError("Não foi possível conectar. Tente novamente.");
    } finally {
      setBusy(false);
    }
  }

  if (recovering) return (
    <div className={styles.formWrap}>
      <span className={styles.eyebrow}>SUA CONTA EVOLUT</span>
      <h1>Recuperar acesso</h1>
        <p className={styles.intro}>Informe o e-mail usado no cadastro para solicitar um link de redefinição.</p>
      <form className={styles.form} onSubmit={requestRecovery}>
        <label className={styles.field}>E-mail
          <input type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
        </label>
        {error && <p className={styles.error} role="alert">{error}</p>}
        {notice && <p className={styles.intro} role="status">{notice}</p>}
        <button className={styles.primary} disabled={busy || !available?.passwordReset}>
          {busy ? "Enviando…" : "Enviar link de recuperação"}
        </button>
        {available && !available.passwordReset && (
          <p className={styles.note}>O envio de e-mails ainda está sendo configurado. Tente novamente mais tarde.</p>
        )}
      </form>
      <p className={styles.switch}><button type="button" onClick={closeRecovery}>Voltar ao login</button></p>
    </div>
  );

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
            <ProviderIcon provider={id} />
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
            <input type={visible ? "text" : "password"} autoComplete={isSignUp ? "new-password" : "current-password"} required minLength={isSignUp ? 8 : undefined} maxLength={128} value={password} onChange={(e) => setPassword(e.target.value)} placeholder={isSignUp ? "8 caracteres, letras e números" : "Sua senha"} />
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
      {!isSignUp && <p className={styles.switch}><button type="button" onClick={openRecovery}>Esqueci minha senha</button></p>}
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
