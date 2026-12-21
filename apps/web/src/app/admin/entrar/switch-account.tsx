"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { authClient } from "@/lib/auth-client";

export default function SwitchAdminAccount() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  async function signOut() {
    setBusy(true);
    try {
      const result = await authClient.signOut();
      if (result.error) throw new Error("Falha ao sair.");
      router.refresh();
    } catch {
      setError("Não foi possível sair. Tente novamente.");
    } finally {
      setBusy(false);
    }
  }
  return <div>
    <h1>Acesso administrativo</h1>
    <p>Esta conta não tem permissão para abrir a central. Entre com a conta administrativa verificada.</p>
    <button className="evolut-primary-button" disabled={busy} onClick={() => void signOut()}>
      {busy ? "Saindo…" : "Sair e trocar de conta"}
    </button>
    {error && <p role="alert">{error}</p>}
    <p><Link href="/">Voltar ao Evolut Fit</Link></p>
  </div>;
}
