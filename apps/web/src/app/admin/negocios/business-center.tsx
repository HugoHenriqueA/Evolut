"use client";

import { useState } from "react";
import { useMutation, useQuery } from "convex/react";
import { api } from "@app-mobile/backend/convex/_generated/api";
import styles from "../conversao/dashboard.module.css";

const money = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" });
function currentMonth() {
  const parts = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Sao_Paulo", year: "numeric", month: "2-digit" }).formatToParts(new Date());
  return parts.find(p => p.type === "year")!.value + "-" + parts.find(p => p.type === "month")!.value;
}
const date = new Intl.DateTimeFormat("pt-BR", { timeZone: "America/Sao_Paulo", dateStyle: "short", timeStyle: "short" });

export default function BusinessCenter() {
  const [month, setMonth] = useState(currentMonth);
  const data = useQuery(api.business.overview, { month });
  const createProject = useMutation(api.business.createProject);
  const createTask = useMutation(api.business.createTask);
  const setTaskDone = useMutation(api.business.setTaskDone);
  const addFinance = useMutation(api.finance.add);
  const [name, setName] = useState("");
  const [title, setTitle] = useState("");
  const [due, setDue] = useState("");
  const [project, setProject] = useState("evolut");
  const [remind, setRemind] = useState(true);
  const [kind, setKind] = useState<"revenue" | "expense">("expense");
  const [amount, setAmount] = useState("");
  const [description, setDescription] = useState("");
  const [day, setDay] = useState("");
  const [status, setStatus] = useState("");
  const [busy, setBusy] = useState(false);
  async function run(action: () => Promise<unknown>, message: string) {
    setBusy(true);
    try { await action(); setStatus(message); }
    catch { setStatus("Não foi possível concluir. Confira os dados e tente novamente."); }
    finally { setBusy(false); }
  }
  if (data === undefined) return <main className={styles.page}>Carregando central…</main>;
  if (!data) return <main className={styles.page}>Acesso negado.</main>;
  const revenue = data.projects.reduce((sum, p) => sum + p.revenue, 0);
  const expense = data.projects.reduce((sum, p) => sum + p.expense, 0);
  const projectSelect = <label>Projeto<select value={project} onChange={e => setProject(e.target.value)}>
    {data.projects.map(p => <option key={p.key} value={p.key}>{p.name}</option>)}
  </select></label>;
  return <main className={styles.page}>
    <header className={styles.header}>
      <a href="/admin/conversao">← Gestão do Evolut</a>
      <p>ÁREA PRIVADA</p><h1>Central de negócios</h1>
      <p>Seus projetos, compromissos e resultados em um só lugar.</p>
    </header>
    {status && <p role="status">{status}</p>}
    <section className={styles.card}>
      <h2>Resultado financeiro</h2>
      <label>Mês <input type="month" value={month} onChange={e => { if (e.target.value) setMonth(e.target.value); }} /></label>
      <div className={styles.grid}>
        <div><small>Receitas lançadas</small><strong className={styles.number}>{money.format(revenue / 100)}</strong></div>
        <div><small>Despesas lançadas</small><strong className={styles.number}>{money.format(expense / 100)}</strong></div>
        <div><small>Saldo estimado</small><strong className={styles.number}>{money.format((revenue - expense) / 100)}</strong></div>
      </div>
      <p>Valores dos lançamentos registrados. Taxas e estornos precisam ser registrados como despesas enquanto não houver integração financeira ativa.</p>
      {data.capped && <p role="alert">Resumo limitado aos primeiros 10.000 lançamentos do mês.</p>}
      {data.projects.map(p => <div className={styles.metric} key={p.key}><div className={styles.row}>
        <b>{p.name}</b><span>Saldo {money.format((p.revenue - p.expense) / 100)}</span>
      </div></div>)}
      <form className={styles.financeForm} onSubmit={e => {
        e.preventDefault();
        const normalized = amount.replace(",", ".");
        if (!/^\d+(\.\d{1,2})?$/.test(normalized) || Number(normalized) <= 0) { setStatus("Informe um valor válido."); return; }
        void run(async () => {
          await addFinance({ projectKey: project, kind, amountCents: Math.round(Number(normalized) * 100), day, description });
          setMonth(day.slice(0, 7)); setAmount(""); setDescription("");
        }, "Lançamento registrado.");
      }}>
        {projectSelect}
        <label>Tipo<select value={kind} onChange={e => setKind(e.target.value as typeof kind)}>
          <option value="expense">Despesa</option><option value="revenue">Receita</option>
        </select></label>
        <label>Valor em R$<input required inputMode="decimal" placeholder="15,00" value={amount} onChange={e => setAmount(e.target.value)} /></label>
        <label>Data<input required type="date" value={day} onChange={e => setDay(e.target.value)} /></label>
        <label>Descrição<input required maxLength={120} value={description} onChange={e => setDescription(e.target.value)} /></label>
        <button disabled={busy}>Registrar</button>
      </form>
    </section>
    <section className={styles.card}>
      <h2>Projetos</h2>
      <form className={styles.financeForm} onSubmit={e => {
        e.preventDefault(); void run(async () => { await createProject({ name }); setName(""); }, "Projeto criado.");
      }}>
        <label>Nome do novo projeto<input required maxLength={60} value={name} onChange={e => setName(e.target.value)} /></label>
        <button disabled={busy}>Adicionar projeto</button>
      </form>
    </section>
    <section className={styles.card}>
      <h2>Agenda e tarefas</h2><p>Horários de Brasília. Os lembretes são enviados ao e-mail administrativo.</p>
      <form className={styles.financeForm} onSubmit={e => {
        e.preventDefault(); void run(async () => {
          await createTask({ projectKey: project, title, dueAt: new Date(due + "-03:00").getTime(), remind });
          setTitle(""); setDue("");
        }, "Tarefa criada.");
      }}>
        {projectSelect}
        <label>Tarefa<input required maxLength={120} value={title} onChange={e => setTitle(e.target.value)} /></label>
        <label>Data e hora<input required type="datetime-local" value={due} onChange={e => setDue(e.target.value)} /></label>
        <label><span><input type="checkbox" checked={remind} onChange={e => setRemind(e.target.checked)} /> Lembrar por e-mail</span></label>
        <button disabled={busy}>Agendar</button>
      </form>
      {!data.tasks.length && <p>Nenhuma tarefa cadastrada.</p>}
      {data.tasksCapped && <p>Exibindo as 500 tarefas mais recentes por data.</p>}
      {data.tasks.map(t => <div className={styles.metric} key={t._id}><div className={styles.row}>
        <span>{t.done ? "✓ " : ""}{t.title} · {data.projects.find(p => p.key === t.projectKey)?.name ?? t.projectKey}</span>
        <span>{date.format(t.dueAt)}</span>
        <button disabled={busy} onClick={() => void run(() => setTaskDone({ id: t._id, done: !t.done }), "Tarefa atualizada.")}>
          {t.done ? "Reabrir" : "Concluir"}
        </button>
      </div></div>)}
    </section>
  </main>;
}
