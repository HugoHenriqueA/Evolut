"use client";

import { useMutation, useQuery } from "convex/react";
import { useEffect, useRef, useState } from "react";
import { api } from "@app-mobile/backend/convex/_generated/api";
import SignInForm from "@/components/sign-in-form";
import SignUpForm from "@/components/sign-up-form";
import { readLegacyEvolutData } from "@/lib/evolut-legacy-import";
import EvolutApp from "./EvolutApp";

type AuthMode = "sign-in" | "sign-up";

export default function EvolutEntry() {
  const user = useQuery(api.auth.getCurrentUser);
  const importLegacy = useMutation(api.evolut.importLegacy);
  const importStarted = useRef(false);
  const [mode, setMode] = useState<AuthMode>("sign-in");
  const [importState, setImportState] = useState<"checking" | "ready" | "error">(
    "checking",
  );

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

    const legacyData = readLegacyEvolutData();
    if (!legacyData) {
      setImportState("ready");
      return;
    }

    importStarted.current = true;
    setImportState("checking");

    void importLegacy(legacyData)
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
    return <LoadingScreen label="Carregando seu Evolut..." />;
  }

  if (!user) {
    return (
      <main className="evolut-auth-screen">
        <div className="evolut-auth-brand">
          <span className="brand-mark" />
          <span className="brand-name">EVOLUT</span>
        </div>
        <section className="evolut-auth-card">
          {mode === "sign-in" ? (
            <SignInForm onSwitchToSignUp={() => setMode("sign-up")} />
          ) : (
            <SignUpForm onSwitchToSignIn={() => setMode("sign-in")} />
          )}
        </section>
      </main>
    );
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

  return <EvolutApp />;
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
