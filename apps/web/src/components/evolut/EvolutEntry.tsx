"use client";

import { useMutation, useQuery } from "convex/react";
import { useEffect, useRef, useState } from "react";
import { api } from "@app-mobile/backend/convex/_generated/api";
import SignInForm from "@/components/sign-in-form";
import SignUpForm from "@/components/sign-up-form";
import type { SignupState } from "@/components/auth-form";
import AccountWelcome from "@/components/account-welcome";
import { readLegacyEvolutData } from "@/lib/evolut-legacy-import";
import EvolutApp from "./EvolutApp";
import NutritionIntakeQuestionnaire, {
  emptyDiarySetup,
  emptyIntakeResponses,
  type NutritionIntakeResponses,
} from "./screens/NutritionIntakeQuestionnaire";

type AuthMode = "sign-in" | "sign-up";

export default function EvolutEntry() {
  const user = useQuery(api.auth.getCurrentUser);
  const importLegacy = useMutation(api.evolut.importLegacy);
  const importStarted = useRef(false);
  const [mode, setMode] = useState<AuthMode>("sign-in");
  const [signupState, setSignupState] = useState<SignupState>("idle");
  const [importState, setImportState] = useState<"checking" | "ready" | "error">("checking");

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

  if (user === undefined) {
    return <LoadingScreen label="Carregando seu Evolut Fit..." />;
  }

  if (!user) {
    return (
      <main className="evolut-auth-screen">
        <div className="evolut-auth-brand">
          <span className="brand-mark" />
          <span className="brand-name">EVOLUT FIT</span>
        </div>
        <section className="evolut-auth-card">
          {mode === "sign-in" ? (
            <SignInForm onSwitchToSignUp={() => setMode("sign-up")} />
          ) : (
            <SignUpForm onSwitchToSignIn={() => setMode("sign-in")} onSignupState={setSignupState} />
          )}
        </section>
      </main>
    );
  }

  if (signupState === "pending") return <LoadingScreen label="Finalizando seu cadastro…" />;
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
  const saveIntake = useMutation(api.evolut.saveIntake);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [welcomed, setWelcomed] = useState(false);

  if (intake === undefined) return <LoadingScreen label="Carregando sua conta…" />;
  if (intake?.setup?.status) return <EvolutApp />;
  if (welcomeName && !welcomed) return <AccountWelcome name={welcomeName} onContinue={() => setWelcomed(true)} />;

  async function save(answers: NutritionIntakeResponses, weights?: { weightKg?: number; goalWeightKg?: number }) {
    if (busy) return;
    setBusy(true);
    setError("");
    try {
      const date = new Date();
      const day = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
      await saveIntake({ answers, ...(weights ? { weights: { ...weights, day } } : {}) });
    } catch {
      setError("Não foi possível salvar suas preferências. Tente de novo.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="ev-app ev-first-visit">
      <div className="ev-first-visit-brand">
        <span aria-hidden="true" /> EVOLUT FIT
      </div>
      <NutritionIntakeQuestionnaire
        firstVisit
        initialResponses={intake ?? undefined}
        busy={busy}
        error={error}
        onSave={(answers, weights) => void save(answers, weights)}
        onSkip={(weights) => void save({ ...(intake ?? emptyIntakeResponses), setup: emptyDiarySetup }, weights)}
      />
    </main>
  );
}

function LoadingScreen({ label }: { label: string }) {
  return (
    <main className="evolut-auth-screen">
      <div className="evolut-loading" role="status">
        {label}
      </div>
    </main>
  );
}
