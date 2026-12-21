"use client";

import Link from "next/link";
import { useQuery } from "convex/react";
import { api } from "@app-mobile/backend/convex/_generated/api";
import { feedbackReasons } from "@/components/conversion-feedback";

export default function ConversionDashboard() {
  const summary = useQuery(api.insights.feedbackSummary);
  return <main className="evolut-auth-screen"><article className="evolut-auth-card">
    <h1>Feedback de cadastro</h1>
    {summary === undefined ? <p>Carregando…</p> : summary === null ?
      <p>Acesso restrito a administradores com e-mail verificado.</p> : <>
      <p>Últimos 30 dias · {summary.total}{summary.capped ? "+" : ""} respostas</p>
      <ul>{feedbackReasons.map(([key, label]) => <li key={key} style={{ margin: "12px 0" }}>
        {label} · {summary.counts[key]}
        <progress max={Math.max(1, summary.total)} value={summary.counts[key]} style={{ display: "block", width: "100%" }} />
      </li>)}</ul>
      {summary.capped && <p>Exibindo até 2.000 respostas.</p>}
    </>}
    <Link href="/">Voltar ao Evolut Fit</Link>
  </article></main>;
}
