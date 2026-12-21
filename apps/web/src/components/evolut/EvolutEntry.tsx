"use client";

import { useMutation, useQuery } from "convex/react";
import { useEffect, useRef, useState } from "react";
import { api } from "@app-mobile/backend/convex/_generated/api";
import SignInForm from "@/components/sign-in-form";
import SignUpForm from "@/components/sign-up-form";
import SignupPlanPicker from "@/components/signup-plan-picker";
import type { SignupState } from "@/components/auth-form";
import AccountWelcome from "@/components/account-welcome";
import AuthArrival from "@/components/auth-arrival";
import AuthInterlude from "@/components/auth-interlude";
import entryStyles from "@/components/auth-interlude.module.css";
import { readLegacyEvolutData } from "@/lib/evolut-legacy-import";
import EvolutApp, { challengeInviteFromUrl, challengeInviteStorageKey } from "./EvolutApp";
import MemberIdentity from "./MemberIdentity";
import NutritionIntakeQuestionnaire, {
  emptyDiarySetup,
  emptyIntakeResponses,
  type NutritionIntakeResponses,
} from "./screens/NutritionIntakeQuestionnaire";

type AuthMode = "sign-in" | "sign-up";

export default function EvolutEntry({ initialMode = "sign-in" }: { initialMode?: AuthMode }) {
  const user = useQuery(api.auth.getCurrentUser);
  const importLegacy = useMutation(api.evolut.importLegacy);
  const importStarted = useRef(false);
  const [mode, setMode] = useState<AuthMode>(initialMode);
  const [signupState, setSignupState] = useState<SignupState>("idle");
  const [importState, setImportState] = useState<"checking" | "ready" | "error">("checking");
  const [opening, setOpening] = useState(true);

  useEffect(() => {
    const code = challengeInviteFromUrl();
    if (code) {
      try {
        window.sessionStorage.setItem(challengeInviteStorageKey, code);
      } catch {
        // The invitation message also includes a code that can be pasted manually.
      }
    }
  }, []);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setOpening(false);
      return;
    }
    const timer = window.setTimeout(() => setOpening(false), 820);
    return () => window.clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (user === undefined) return;
    if (!user) {
      setImportState("ready");
      return;
    }
    if (importStarted.current) return;

    const marker = `evolut_imported_${user._id}`;
    if (window.localStorage.getItem(marker)) {
      setImportState("ready");
      return;
    }
    const legacyAlreadyClaimed = Object.keys(window.localStorage).some((key) =>
      key.startsWith("evolut_imported_"),
    );
    if (legacyAlreadyClaimed) {
      setImportState("ready");
      return;
    }

    const legacyData = readLegacyEvolutData();
    if (!legacyData) {
      setImportState("ready");
      return;
    }

    importStarted.current = true;
    setImportState("checking");

    void importLegacy({ ...legacyData, timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone })
      .then(() => {
        window.localStorage.setItem(marker, legacyData.importKey);
        setImportState("ready");
      })
      .catch(() => {
        importStarted.current = false;
        setImportState("error");
      });
  }, [importLegacy, user]);

  if (opening || user === undefined) return <LoadingScreen label="Abrindo o Evolut Fit…" />;

  if (!user) {
    return (
      <AuthArrival mode={mode}>
        {mode === "sign-in" ? (
          <SignInForm onSwitchToSignUp={() => setMode("sign-up")} />
        ) : (
          <SignUpForm onSwitchToSignIn={() => setMode("sign-in")} onSignupState={setSignupState} />
        )}
      </AuthArrival>
    );
  }

  if (signupState === "pending") return <LoadingScreen label="Finalizando seu cadastro…" />;
  if (signupState === "plans") return (
    <AuthArrival mode="sign-up">
      <SignupPlanPicker requiresEmail={false} onFree={() => setSignupState("welcome")} />
    </AuthArrival>
  );
  if (signupState === "welcome") {
    return <AccountWelcome name={user.name} onContinue={() => setSignupState("idle")} />;
  }

  if (importState === "checking") {
    return <LoadingScreen label="Importando seus dados salvos..." />;
  }

  if (importState === "error") {
    return (
      <main className="evolut-auth-screen">
        <section className="evolut-auth-card">
          <h1>Não foi possível importar seus dados</h1>
          <p>Seus dados antigos continuam salvos neste navegador.</p>
          <button
            className="evolut-primary-button"
            onClick={() => {
              importStarted.current = false;
              setImportState("checking");
              window.location.reload();
            }}
            type="button"
          >
            Tentar novamente
          </button>
        </section>
      </main>
    );
  }

  return <FirstVisit key={user._id} welcomeName={user.emailVerified ? user.name : undefined} />;
}

function FirstVisit({ welcomeName }: { welcomeName?: string }) {
  const intake = useQuery(api.evolut.getIntake);
  const identity = useQuery(api.evolut.getMemberIdentity);
  const saveIntake = useMutation(api.evolut.saveIntake);
  const date = new Date();
  const day = new Date(date.getTime() - date.getTimezoneOffset() * 60_000).toISOString().slice(0, 10);
  const needsIntake = Boolean(identity && !intake?.setup?.status);
  const dashboard = useQuery(api.evolut.getDashboard, needsIntake ? { day, month: day.slice(0, 7) } : "skip");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [welcomed, setWelcomed] = useState(false);

  if (intake === undefined || identity === undefined || (needsIntake && dashboard === undefined)) return <LoadingScreen label="Carregando sua conta…" />;
  if (!intake?.setup?.status && welcomeName && !welcomed) return <AccountWelcome name={welcomeName} onContinue={() => setWelcomed(true)} />;
  if (!identity) return (
    <main className={`ev-app ev-first-visit ${entryStyles.screenReveal}`}>
      <div className="ev-first-visit-brand"><span aria-hidden="true" /> EVOLUT FIT</div>
      <MemberIdentity suggestedName={welcomeName} onDone={() => undefined} />
    </main>
  );
  if (intake?.setup?.status) return <EvolutApp />;

  async function save(
    answers: NutritionIntakeResponses,
    weights?: { weightKg?: number; goalWeightKg?: number },
    preservePreviousOnSkip = false,
  ) {
    if (busy) return;
    setBusy(true);
    setError("");
    try {
      await saveIntake({
        answers,
        ...(preservePreviousOnSkip ? { preservePreviousOnSkip: true } : {}),
        ...(weights ? { weights: { ...weights, day } } : {}),
      });
    } catch {
      setError("Não foi possível salvar suas preferências. Tente de novo.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className={`ev-app ev-first-visit ${entryStyles.screenReveal}`}>
      <div className="ev-first-visit-brand">
        <span aria-hidden="true" /> EVOLUT FIT
      </div>
      <NutritionIntakeQuestionnaire
        firstVisit
        initialResponses={intake ?? undefined}
        initialWeights={dashboard && { weightKg: dashboard.profile.weightKg, goalWeightKg: dashboard.profile.goals.weightKg }}
        busy={busy}
        error={error}
        onSave={(answers, weights) => void save(answers, weights)}
        onSkip={(weights) => void save({ ...emptyIntakeResponses, setup: emptyDiarySetup }, weights, true)}
      />
    </main>
  );
}

function LoadingScreen({ label }: { label: string }) {
  return <AuthInterlude label={label} />;
}
