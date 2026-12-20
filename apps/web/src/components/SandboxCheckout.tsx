"use client";

import Link from "next/link";
import { useAction, useQuery } from "convex/react";
import { useState } from "react";
import { api } from "@app-mobile/backend/convex/_generated/api";
import { ENV } from "@/env";
import styles from "../app/planos/plans.module.css";

export default function SandboxCheckout() {
  const billing = useQuery(api.billing.getStatus, ENV.NEXT_PUBLIC_BILLING_SANDBOX ? {} : "skip");
  const checkout = useAction(api.billing.createLaunchCheckout);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function start() {
    setBusy(true);
    setError("");
    try {
      const { url } = await checkout({});
      window.location.assign(url);
    } catch {
      setError("Não foi possível abrir o checkout de teste. Tente novamente.");
      setBusy(false);
    }
  }

  if (!ENV.NEXT_PUBLIC_BILLING_SANDBOX)
    return <p className={styles.availability} role="status">Pagamentos em breve. O cadastro gratuito já está disponível.</p>;
  if (!billing)
    return (
      <p className={styles.availability} role="status">
        Verificando disponibilidade…
      </p>
    );
  if (!billing.enabled)
    return (
      <p className={styles.availability} role="status">
        Pagamentos em breve. O cadastro gratuito já está disponível.
      </p>
    );
  if (billing.accessUntil)
    return (
      <p className={styles.availability} role="status">
        Plus de teste ativo até{" "}
        {new Date(billing.accessUntil).toLocaleDateString("pt-BR", {
          timeZone: "America/Sao_Paulo",
        })}
        .
      </p>
    );
  if (!billing.signedIn)
    return (
      <div>
        <p className={styles.availability}>
          Ambiente de teste, sem cobrança real. Entre na conta para continuar.
        </p>
        <Link href="/?cadastro=1" className={styles.button}>
          Criar conta
        </Link>{" "}
        <Link href="/" className={styles.back}>
          Entrar
        </Link>
      </div>
    );
  return (
    <div>
      <p className={styles.availability} role="status">
        Ambiente de teste. A confirmação do Asaas ativa o Plus automaticamente.
      </p>
      <button type="button" className={styles.button} disabled={busy} onClick={() => void start()}>
        {busy ? "Abrindo checkout…" : "Testar pagamento com Asaas"}
      </button>
      {error && <p role="alert">{error}</p>}
    </div>
  );
}
