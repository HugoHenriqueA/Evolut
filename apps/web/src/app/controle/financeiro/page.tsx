"use client";

import Link from "next/link";
import { useQuery } from "convex/react";
import { api } from "@app-mobile/backend/convex/_generated/api";
import styles from "../../planos/plans.module.css";

function currentMonth() {
  const parts = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Sao_Paulo", year: "numeric", month: "2-digit" }).formatToParts(new Date());
  const year = Number(parts.find(p => p.type === "year")?.value);
  const month = Number(parts.find(p => p.type === "month")?.value);
  const next = new Date(Date.UTC(year, month, 1));
  return { start: Date.parse(`${year}-${String(month).padStart(2, "0")}-01T00:00:00-03:00`),
    end: Date.parse(`${next.getUTCFullYear()}-${String(next.getUTCMonth() + 1).padStart(2, "0")}-01T00:00:00-03:00`) };
}

const money = (cents: number) => (cents / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

export default function FinancePage() {
  const summary = useQuery(api.webBilling.financeSummary, currentMonth());
  return <main className={styles.page}><div className={styles.container}>
    <header className={styles.header}><strong>EVOLUT FIT</strong><Link href="/" className={styles.back}>Voltar ao app</Link></header>
    <section className={styles.offer}>
      <h1>Financeiro web</h1>
      {summary === undefined ? <p role="status">Verificando acesso…</p> : summary === null ? <p>Acesso restrito à administração.</p> : <>
        <p>Vendas Asaas do mês atual.</p>
        {!summary.enabled && <p role="status">Vendas web pelo Asaas desativadas.</p>}
        <p>Pedidos pagos registrados · {summary.orders}</p>
        <p>Receita bruta · {money(summary.grossCents)}</p>
        <p>Líquido Asaas · {summary.netCents === null ? "Aguardando conciliação" : money(summary.netCents)}</p>
        <p>Pedidos suspensos ou estornados · {summary.revoked}</p>
        {summary.truncated && <p role="alert">Resumo limitado aos primeiros mil pedidos.</p>}
        <p>O líquido considera taxas registradas. Despesas externas e impostos ainda precisam ser contabilizados.</p>
      </>}
    </section>
  </div></main>;
}
