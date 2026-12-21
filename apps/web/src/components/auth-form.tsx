"use client";

import { CloseButton, WindowLink } from "@/components/window-navigation";

import { Eye, EyeOff } from "lucide-react";
import { useRouter } from "next/navigation";
import { useQuery } from "convex/react";
import { useId, useRef, useState, type FormEvent } from "react";
import { api } from "@app-mobile/backend/convex/_generated/api";
import { formatMobilePhone, isBrazilianMobile, mobilePhoneDigits, termsPath, termsVersion } from "@app-mobile/backend/convex/registrationDetails";
import { authClient } from "@/lib/auth-client";
import { signupPlanCallback } from "@/lib/plans";
import SignupPlanPicker from "./signup-plan-picker";
import styles from "./auth-form.module.css";

export type SignupState = "idle" | "pending" | "plans" | "welcome";

type Props = {
  mode: "sign-in" | "sign-up";
  onSwitch?: () => void;
  onSignupState?: (state: SignupState) => void;
  initialEmail?: string;
};

function authError(message?: string, code?: string) {
  if (code === "MOBILE_PHONE_REQUIRED") return "Informe um celular brasileiro com DDD e nove dígitos.";
  if (code === "TERMS_ACCEPTANCE_REQUIRED") return "Confirme que leu e aceita os Termos e Condições de Uso.";
  if (code === "VERIFICATION_UNAVAILABLE") return "O envio de confirmação está indisponível. Tente novamente mais tarde.";
  const detail = `${code ?? ""} ${message ?? ""}`.toLowerCase();
  if (detail.includes("origin")) return "Este endereço ainda não está autorizado a entrar. Avise o suporte do Evolut Fit.";
  if (detail.includes("already") || detail.includes("exists")) return "Já existe uma conta com este e-mail. Tente entrar.";
  if (detail.includes("invalid") || detail.includes("credential")) {
    return "E-mail ou senha incorretos. Confira os dados ou recupere sua senha.";
  }
  return "Não foi possível continuar. Tente novamente em instantes.";
}

export default function AuthForm({ mode, onSwitch, onSignupState, initialEmail = "" }: Props) {
  const router = useRouter();
  const available = useQuery(api.auth.getLoginProviders);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [acceptedTerms, setAcceptedTerms] = useState(false);
  const [email, setEmail] = useState(initialEmail);
  const [password, setPassword] = useState("");
  const [passwordConfirmation, setPasswordConfirmation] = useState("");
  const [passwordMismatch, setPasswordMismatch] = useState(false);
  const confirmationField = useRef<HTMLInputElement>(null);
  const passwordId = useId();
  const confirmationId = useId();
  const confirmationErrorId = useId();
  const [visible, setVisible] = useState(false);
  const [confirmationVisible, setConfirmationVisible] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [recovering, setRecovering] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [choosingPlan, setChoosingPlan] = useState(false);
  const [notice, setNotice] = useState("");
  const isSignUp = mode === "sign-up";

  function clearPasswords() {
    setPassword("");
    setPasswordConfirmation("");
    setPasswordMismatch(false);
    setVisible(false);
    setConfirmationVisible(false);
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    setError("");
    if (isSignUp && (!/\p{L}/u.test(password) || !/\p{N}/u.test(password))) {
      setError("Use pelo menos 8 caracteres, com uma letra e um número. Símbolos são opcionais.");
      return;
    }
    if (isSignUp && password !== passwordConfirmation) {
      setPasswordMismatch(true);
      confirmationField.current?.focus();
      return;
    }
    if (isSignUp && (!isBrazilianMobile(phone) || !acceptedTerms)) {
      setError(authError(undefined, !isBrazilianMobile(phone) ? "MOBILE_PHONE_REQUIRED" : "TERMS_ACCEPTANCE_REQUIRED"));
      return;
    }
    setBusy(true);
    try {
      const credentials = { email: email.trim().toLowerCase(), password };
      if (isSignUp) onSignupState?.("pending");
      let result = isSignUp
        ? await authClient.signUp.email({ ...credentials, name: name.trim(), callbackURL: signupPlanCallback, ...{ mobilePhone: phone, acceptedTerms, termsVersion } })
        : await authClient.signIn.email(credentials);
      const created = isSignUp && !result.error;
      if (isSignUp && result.error && /already|exists/i.test(`${result.error.code} ${result.error.message}`)) {
        onSignupState?.("idle");
        result = await authClient.signIn.email(credentials);
        if (result.error) {
          setError("");
          setNotice("Se você já tem uma conta, entre com a senha usada antes ou solicite um link para redefini-la.");
          clearPasswords();
          setRecovering(true);
          return;
        }
      }
      if (result.error) {
        if (isSignUp) onSignupState?.("idle");
        if (result.error.code === "EMAIL_NOT_VERIFIED") {
          openConfirmation(false);
          return;
        }
        setError(authError(result.error.message, result.error.code));
        return;
      }
      if (created) {
        if (!result.data?.token) {
          onSignupState?.("idle");
          clearPasswords();
          setChoosingPlan(true);
          return;
        }
        onSignupState?.("plans");
        return;
      }
      router.replace("/");
      router.refresh();
    } catch {
      if (isSignUp) onSignupState?.("idle");
      setError("Não foi possível conectar. Confira sua internet e tente novamente.");
    } finally {
      setBusy(false);
    }
  }

  function switchMode() {
    setError("");
    setNotice("");
    clearPasswords();
    onSwitch?.();
  }

  function openConfirmation(afterSignup: boolean) {
    clearPasswords();
    setConfirming(true);
    setNotice(afterSignup ? "Se o endereço puder ser confirmado, você receberá um link. Confira também a pasta de spam." : "Confirme seu endereço pelo link recebido. Se precisar, solicite outro abaixo.");
  }

  function closeConfirmation() {
    setConfirming(false);
    setNotice("");
    setError("");
    if (isSignUp) onSwitch?.();
  }

  async function resendConfirmation() {
    if (busy) return;
    setBusy(true);
    setError("");
    setNotice("");
    try {
      const result = await authClient.sendVerificationEmail({ email: email.trim().toLowerCase() });
      if (result.error?.status === 429) {
        setError("Aguarde um minuto antes de solicitar outro link.");
      } else if (result.error && result.error.code !== "EMAIL_ALREADY_VERIFIED") {
        setError("Não foi possível solicitar o link. Tente novamente em instantes.");
      } else {
        setNotice("Se o endereço ainda precisar de confirmação, você receberá um link. Confira também a pasta de spam.");
      }
    } catch {
      setError("Não foi possível conectar. Tente novamente.");
    } finally {
      setBusy(false);
    }
  }

  if (choosingPlan) return (
    <SignupPlanPicker onFree={() => {
      setChoosingPlan(false);
      openConfirmation(true);
      void resendConfirmation();
    }} />
  );

  if (confirming) return (
    <div className={styles.formWrap}>
      <span className={styles.eyebrow}>SUA CONTA EVOLUT FIT</span>
      <header className="evolut-window-title">
        <h1>Confirme seu e-mail</h1>
        <CloseButton label="Fechar confirmação de e-mail" onClick={closeConfirmation} disabled={busy} />
      </header>
      <p className={styles.intro}><strong>{email.trim()}</strong></p>
      {notice && <p className={styles.intro} role="status">{notice}</p>}
      {error && <p className={styles.error} role="alert">{error}</p>}
      <button className={styles.primary} disabled={busy || !available?.verificationEmail} type="button" onClick={() => void resendConfirmation()}>
        {busy ? "Aguarde…" : "Reenviar link de confirmação"}
      </button>
      {available && !available.verificationEmail && <p className={styles.note}>O reenvio está indisponível no momento.</p>}
      <p className={styles.switch}><button type="button" disabled={busy} onClick={closeConfirmation}>Voltar ao login</button></p>
      {isSignUp && <p className={styles.switch}><button type="button" disabled={busy} onClick={() => { setConfirming(false); setNotice(""); setError(""); }}>Corrigir endereço</button></p>}
    </div>
  );

  function openRecovery() {
    setError("");
    setNotice("");
    clearPasswords();
    setRecovering(true);
  }

  function closeRecovery() {
    setRecovering(false);
    setError("");
    setNotice("");
    if (isSignUp) onSwitch?.();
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
      <span className={styles.eyebrow}>SUA CONTA EVOLUT FIT</span>
      <header className="evolut-window-title">
        <h1>Recuperar acesso</h1>
        <CloseButton label="Fechar recuperação de acesso" onClick={closeRecovery} />
      </header>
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
      <span className={styles.eyebrow}>SUA CONTA EVOLUT FIT</span>
      <h1>{isSignUp ? "Crie sua conta" : "Entre no Evolut Fit"}</h1>
      <p className={styles.intro}>
        {isSignUp ? "Comece a acompanhar sua evolução em um só lugar." : "Acesse seus registros e continue sua jornada."}
      </p>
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
        {isSignUp && (
          <label className={styles.field}>
            Celular com DDD
            <input type="tel" autoComplete="tel-national" required value={formatMobilePhone(phone)}
              placeholder="(34) 91234-5678" aria-describedby="signup-phone-purpose"
              onChange={(event) => {
                const input = event.target;
                const digits = mobilePhoneDigits(input.value).slice(0, 11);
                const preceding = mobilePhoneDigits(input.value.slice(0, input.selectionStart ?? 0)).length;
                if ((event.nativeEvent as InputEvent).inputType === "deleteContentBackward" && digits === phone && preceding > 0) {
                  setPhone(digits.slice(0, preceding - 1) + digits.slice(preceding));
                } else {
                  setPhone(digits);
                }
              }} />
            <small id="signup-phone-purpose" className={styles.note}>Usado para contato sobre sua conta e para atendimento.</small>
          </label>
        )}
        <div className={styles.field}>
          <label htmlFor={passwordId}>Senha</label>
          <span className={styles.password}>
            <input id={passwordId} type={visible ? "text" : "password"} autoComplete={isSignUp ? "new-password" : "current-password"}
              autoCapitalize="none" autoCorrect="off" spellCheck={false} required minLength={isSignUp ? 8 : undefined} maxLength={128} value={password} onChange={(event) => {
              setPassword(event.target.value);
              setPasswordMismatch(false);
            }} placeholder={isSignUp ? "8 caracteres, letras e números" : "Sua senha"} />
            <button type="button" onClick={() => setVisible((current) => !current)} aria-controls={passwordId}
              aria-label={visible ? "Ocultar senha" : "Mostrar senha"}>
              {visible ? <EyeOff size={20} aria-hidden="true" /> : <Eye size={20} aria-hidden="true" />}
            </button>
          </span>
        </div>
        {isSignUp && (
          <div className={styles.field}>
            <label htmlFor={confirmationId}>Confirmar senha</label>
            <span className={styles.password}>
              <input
                id={confirmationId}
                ref={confirmationField}
                type={confirmationVisible ? "text" : "password"}
                autoComplete="new-password"
                autoCapitalize="none"
                autoCorrect="off"
                spellCheck={false}
                required
                maxLength={128}
                value={passwordConfirmation}
                aria-invalid={passwordMismatch || undefined}
                aria-describedby={passwordMismatch ? confirmationErrorId : undefined}
                onChange={(event) => {
                  setPasswordConfirmation(event.target.value);
                  setPasswordMismatch(false);
                }}
                placeholder="Digite a mesma senha"
              />
              <button type="button" onClick={() => setConfirmationVisible((current) => !current)} aria-controls={confirmationId}
                aria-label={confirmationVisible ? "Ocultar confirmação de senha" : "Mostrar confirmação de senha"}>
                {confirmationVisible ? <EyeOff size={20} aria-hidden="true" /> : <Eye size={20} aria-hidden="true" />}
              </button>
            </span>
          </div>
        )}
        {isSignUp && passwordMismatch && (
          <p id={confirmationErrorId} className={styles.error} role="alert">As senhas precisam ser iguais.</p>
        )}
        {isSignUp && (
          <div className={styles.termsAcceptance}>
            <label>
              <input type="checkbox" required checked={acceptedTerms} onChange={(event) => setAcceptedTerms(event.target.checked)} />
              <span>Li e aceito os <WindowLink href={termsPath} target="_blank" rel="noopener">Termos e Condições de Uso</WindowLink>.</span>
            </label>
          </div>
        )}
        {error && <p className={styles.error} role="alert">{error}</p>}
        <button className={styles.primary} type="submit" disabled={busy}>
          {busy ? "Aguarde…" : isSignUp ? "Criar minha conta" : "Entrar"}
        </button>
      </form>
      {!isSignUp && <p className={styles.switch}><button type="button" onClick={openRecovery}>Esqueci minha senha</button></p>}
      <p className={styles.note}>
        <WindowLink href="/privacidade">Política de privacidade</WindowLink>
        {!isSignUp && <> · <WindowLink href={termsPath}>Termos e Condições</WindowLink></>}
      </p>
      {onSwitch && (
        <p className={styles.switch}>
          {isSignUp ? "Já tem conta? " : "Ainda não tem conta? "}
          <button type="button" onClick={switchMode} disabled={busy}>
            {isSignUp ? "Entrar" : "Criar conta"}
          </button>
        </p>
      )}
      {onSwitch && <p className={styles.switch}><WindowLink href="/planos">Conhecer os planos</WindowLink></p>}
      <p className={styles.note}>Use um e-mail ao qual você tenha acesso e uma senha criada para o Evolut Fit.</p>
    </div>
  );
}
