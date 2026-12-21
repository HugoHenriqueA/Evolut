"use client";

import Link from "next/link";
import { useAction, useQuery } from "convex/react";
import { useEffect, useState } from "react";
import { api } from "@app-mobile/backend/convex/_generated/api";
import SandboxCheckout from "./SandboxCheckout";
import styles from "../app/planos/plans.module.css";

export default function WebCheckout() {
  const status = useQuery(api.webBilling.status, {});
  const checkout = useAction(api.webBilling.checkout);
  const [browser, setBrowser] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  useEffect(() => {
    const native = () => Boolean((window as Window & { __EVOLUT_NATIVE__?: boolean; ReactNativeWebView?: unknown }).__EVOLUT_NATIVE__ ||
      (window as Window & { ReactNativeWebView?: unknown }).ReactNativeWebView);
    const update = () => setBrowser(!native());
    update();
    window.addEventListener("evolut-native-bridge", update);
    return () => window.removeEventListener("evolut-native-bridge", update);
  }, []);

  async function start() {
    if (!browser || (window as Window & { __EVOLUT_NATIVE__?: boolean }).__EVOLUT_NATIVE__) return;
    setBusy(true);
    setError("");
    try { const result = await checkout({}); window.location.assign(result.url); }
    catch { setError("Não foi possível abrir o pagamento. Tente novamente mais tarde."); setBusy(false); }
  }

  if (status === undefined) return <p role="status">Verificando disponibilidade…</p>;
  if (!status.enabled) return <SandboxCheckout />;
  if (!browser) return <p role="status">A compra pelo aplicativo estará disponível após a integração da loja.</p>;
  if (status.accessUntil) return <p role="status">Plus ativo até {new Date(status.accessUntil).toLocaleDateString("pt-BR", { timeZone: "America/Sao_Paulo" })}.</p>;
  if (!status.signedIn) return <p>Entre com uma conta de e-mail confirmado para continuar. <Link href="/">Entrar</Link></p>;
  return <div>
    <p className={styles.availability}>Pagamento único por Pix ou cartão no ambiente seguro do Asaas.</p>
    <button type="button" className={styles.button} disabled={busy} onClick={() => void start()}>
      {busy ? "Abrindo pagamento…" : "Pagar com Asaas"}
    </button>
    {error && <p role="alert">{error}</p>}
  </div>;
}
