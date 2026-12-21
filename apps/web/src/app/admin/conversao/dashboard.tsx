"use client";

import Link from "next/link";
import { useMutation, useQuery } from "convex/react";
import { useState } from "react";
import type { Doc } from "@app-mobile/backend/convex/_generated/dataModel";
import { api } from "@app-mobile/backend/convex/_generated/api";
import { feedbackReasons } from "@/components/conversion-feedback";
import styles from "./dashboard.module.css";
import FinancePanel from "./finance-panel";
import ProductFeedbackList from "./product-feedback-list";

const labels: Record<string, string> = {
  landing_view: "Entrada", signup_started: "Início do cadastro", signup_submitted: "Conta criada",
  login_success: "Login", onboarding_completed: "Perfil concluído", screen_home: "Início",
  screen_workouts: "Treinos", screen_nutrition: "Nutrição", screen_evolution: "Evolução",
  screen_more: "Mais", screen_achievements: "Medalhas", screen_identity: "Perfil",
  screen_movement: "Movimento", plans_viewed: "Página de planos", launch_selected: "Oferta selecionada",
  workout_started: "Treino iniciado", workout_saved: "Treino salvo", water_added: "Água registrada", meal_added: "Refeição registrada",
};
const statusLabels = { new: "Novo", contacted: "Contatado", scheduled: "Agendado", closed: "Encerrado" } as const;
const dateFormat = new Intl.DateTimeFormat("pt-BR", { dateStyle: "short", timeStyle: "short", timeZone: "America/Sao_Paulo" });

function ContactCard({ item }: { item: Doc<"contactRequests"> }) {
  const update = useMutation(api.usage.updateContact);
  const remove = useMutation(api.usage.deleteContact);
  const [time, setTime] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  async function change(status: "contacted" | "scheduled" | "closed") {
    const scheduledAt = time ? new Date(time + "-03:00").getTime() : undefined;
    if (status === "scheduled" && (!scheduledAt || !Number.isFinite(scheduledAt))) {
      setMessage("Informe o horário combinado em Brasília."); return;
    }
    setBusy(true);
    try {
      await update({ id: item._id, status, ...(status === "scheduled" ? { scheduledAt } : {}) });
      setMessage("Status atualizado.");
    } catch { setMessage("Não foi possível atualizar. Confira o horário."); }
    finally { setBusy(false); }
  }
  async function erase() {
    if (!window.confirm("Excluir este pedido de contato?")) return;
    setBusy(true);
    try { await remove({ id: item._id }); }
    catch { setMessage("Não foi possível excluir."); setBusy(false); }
  }
  const reason = feedbackReasons.find(([key]) => key === item.reason)?.[1] ?? "Outro motivo";
  const wa = "https://wa.me/" + item.phone.replace(/\D/g, "") + "?text=" +
    encodeURIComponent("Olá! Aqui é da equipe Evolut Fit. Você pediu uma conversa sobre sua experiência. Podemos conversar?");
  return <article className={styles.card}>
    <div className={styles.row}><strong>{reason}</strong><span className={styles.tag}>{statusLabels[item.status]}</span></div>
    <p>{item.phone} · Pedido em {dateFormat.format(item.createdAt)}</p>
    {item.preferredAt && <p>Preferência da pessoa · {dateFormat.format(item.preferredAt)}</p>}
    {item.scheduledAt && <p>Horário combinado · {dateFormat.format(item.scheduledAt)}</p>}
    <div className={styles.actions}>
      <a href={wa} target="_blank" rel="noreferrer">WhatsApp</a>
      <a href={"tel:" + item.phone}>Ligar</a>
      <button disabled={busy} onClick={() => void change("contacted")}>Marcar contatado</button>
      <button disabled={busy} onClick={() => void change("closed")}>Encerrar</button>
    </div>
    <label>Horário combinado (Brasília)
      <input type="datetime-local" value={time} onChange={e => setTime(e.target.value)} />
    </label>
    <div className={styles.actions}>
      <button disabled={busy || !time} onClick={() => void change("scheduled")}>Registrar agendamento</button>
      <button disabled={busy} onClick={() => void erase()}>Excluir pedido</button>
    </div>
    {message && <p role="status">{message}</p>}
  </article>;
}

export default function ConversionDashboard() {
  const [days, setDays] = useState<7 | 30>(7);
  const usage = useQuery(api.usage.summary, { days });
  const feedback = useQuery(api.insights.feedbackSummary);
  const contacts = useQuery(api.usage.contactList);
  if (usage === undefined || feedback === undefined || contacts === undefined) return <main className="evolut-auth-screen"><p>Carregando painel…</p></main>;
  if (!usage || !feedback || !contacts) return <main className="evolut-auth-screen"><article className="evolut-auth-card">
    <h1>Painel de análise</h1><p>Entre com uma conta de administrador autorizada.</p><Link href="/">Voltar ao Evolut Fit</Link>
  </article></main>;
  const ranked = [...usage.events].sort((a, b) => b.count - a.count);
  const max = Math.max(1, ...ranked.map(e => e.count));
  const percent = usage.funnel.started ? Math.round(100 * usage.funnel.completed / usage.funnel.started) : 0;
  return <main className={styles.page}>
    <header className={styles.header}>
      <Link href="/">← Evolut Fit</Link><p>GESTÃO DO PRODUTO</p><h1>Uso e conversão</h1>
      <a href="/admin/negocios">Abrir central de negócios →</a><br />
      <a href="/admin/conversao/ajuda">Abrir central de atendimento →</a>
      <div className={styles.actions}>
        {([7, 30] as const).map(n => <button key={n} aria-pressed={days === n} onClick={() => setDays(n)}>Últimos {n} dias</button>)}
      </div>
    </header>
    <section className={styles.grid} aria-label="Resumo">
      <article className={styles.card}><small>Sessões com análise autorizada</small><strong className={styles.number}>{usage.sessions}</strong></article>
      <article className={styles.card}><small>Eventos registrados</small><strong className={styles.number}>{usage.events.reduce((n, e) => n + e.count, 0)}</strong></article>
      <article className={styles.card}><small>Perfil concluído entre sessões iniciadas</small><strong className={styles.number}>{percent}%</strong></article>
    </section>
    <FinancePanel />
    <ProductFeedbackList />
    {usage.capped && <p role="status">Resumo limitado aos 10.000 eventos mais recentes do período.</p>}
    <section className={styles.card}>
      <h2>Etapas do cadastro</h2>
      <p>Sessões que avançaram pelas etapas registradas.</p>
      {([["Iniciado", usage.funnel.started], ["Conta criada", usage.funnel.submitted], ["Perfil concluído", usage.funnel.completed]] as const)
        .map(([name, count]) => <div className={styles.metric} key={name}><div className={styles.row}><span>{name}</span><b>{count}</b></div>
          <progress max={Math.max(1, usage.funnel.started)} value={count} /></div>)}
      <small>A mesma sessão precisa registrar as etapas. Confirmações em outro dispositivo podem ficar de fora. Pagamentos ainda não são contabilizados.</small>
    </section>
    <section className={styles.card}>
      <h2>Uso por ação e tela</h2><p>Eventos registrados e sessões distintas por ação.</p>
      {!ranked.length && <p>Ainda não há eventos com consentimento neste período.</p>}
      {ranked.map(e => <div className={styles.metric} key={e.name}><div className={styles.row}>
        <span>{labels[e.name] ?? e.name}</span><b>{e.count} · {e.sessions} sessões</b></div><progress max={max} value={e.count} /></div>)}
    </section>
    <section className={styles.card}>
      <h2>Motivos de desistência</h2><p>Últimos 30 dias · {feedback.total} respostas voluntárias</p>
      {feedbackReasons.map(([key, label]) => <div className={styles.metric} key={key}><div className={styles.row}>
        <span>{label}</span><b>{feedback.counts[key]}</b></div><progress max={Math.max(1, feedback.total)} value={feedback.counts[key]} /></div>)}
      {feedback.capped && <small>Resumo limitado a 2.000 respostas.</small>}
    </section>
    <section><h2>Pedidos de conversa</h2><p>Somente pessoas que autorizaram contato. Os 100 pedidos mais recentes aparecem aqui.</p>
      {!contacts.length && <p>Nenhum pedido de contato recebido.</p>}
      <div className={styles.contacts}>{contacts.map(item => <ContactCard key={item._id} item={item} />)}</div>
    </section>
  </main>;
}
