"use client";

import { useState } from "react";
import { useMutation, useQuery } from "convex/react";
import { api } from "@app-mobile/backend/convex/_generated/api";
import styles from "./dashboard.module.css";

const currency = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" });
function today() { return new Intl.DateTimeFormat("en-CA", { timeZone: "America/Sao_Paulo", year: "numeric", month: "2-digit", day: "2-digit" }).formatToParts(new Date()).reduce((a, p) => { a[p.type] = p.value; return a; }, {} as Record<string, string>); }

export default function FinancePanel() {
  const now = today();
  const [month, setMonth] = useState(now.year + "-" + now.month);
  const [day, setDay] = useState(now.year + "-" + now.month + "-" + now.day);
  const [kind, setKind] = useState<"revenue" | "expense">("expense");
  const [amount, setAmount] = useState("");
  const [description, setDescription] = useState("");
  const [status, setStatus] = useState("");
  const [busy, setBusy] = useState(false);
  const data = useQuery(api.finance.list, { month });
  const add = useMutation(api.finance.add);
  const remove = useMutation(api.finance.remove);
  async function save() {
    const normalized = amount.replace(",", ".");
    if (!/^\d+(\.\d{1,2})?$/.test(normalized)) { setStatus("Informe um valor válido em reais."); return; }
    const cents = Math.round(Number(normalized) * 100);
    if (!cents || !description.trim() || !day) return;
    setBusy(true);
    try {
      await add({ kind, amountCents: cents, day, description });
      setMonth(day.slice(0, 7)); setAmount(""); setDescription(""); setStatus("Lançamento registrado.");
    } catch { setStatus("Não foi possível registrar. Confira os dados."); }
    finally { setBusy(false); }
  }
  async function erase(id: NonNullable<typeof data>["entries"][number]["_id"]) {
    if (!window.confirm("Excluir este lançamento manual?")) return;
    try { await remove({ id }); setStatus("Lançamento excluído."); }
    catch { setStatus("Não foi possível excluir."); }
  }
  if (!data) return <section className={styles.card}><h2>Financeiro</h2><p>Carregando dados autorizados…</p></section>;
  return <section className={styles.card}>
    <h2>Financeiro</h2><p>Controle manual de receitas recebidas e despesas. O saldo é uma estimativa com base nos lançamentos.</p>
    <label>Mês de referência <input type="month" value={month} onChange={e => { if (e.target.value) setMonth(e.target.value); }} /></label>
    <div className={styles.grid}>
      <div><small>Receita lançada</small><strong className={styles.number}>{currency.format(data.revenue / 100)}</strong></div>
      <div><small>Despesas lançadas</small><strong className={styles.number}>{currency.format(data.expense / 100)}</strong></div>
      <div><small>Saldo estimado</small><strong className={styles.number}>{currency.format((data.revenue - data.expense) / 100)}</strong></div>
    </div>
    {data.capped && <p role="alert">Mais de 1.000 lançamentos. O total exibido está limitado.</p>}
    <form className={styles.financeForm} onSubmit={e => { e.preventDefault(); void save(); }}>
      <label>Tipo <select value={kind} onChange={e => setKind(e.target.value as typeof kind)}>
        <option value="expense">Despesa</option><option value="revenue">Receita recebida</option>
      </select></label>
      <label>Valor em R$ <input inputMode="decimal" required value={amount} onChange={e => setAmount(e.target.value)} placeholder="14,90" /></label>
      <label>Data <input type="date" required value={day} onChange={e => setDay(e.target.value)} /></label>
      <label>Descrição <input required maxLength={120} value={description} onChange={e => setDescription(e.target.value)} placeholder="Ex.: hospedagem" /></label>
      <button disabled={busy} type="submit">Registrar lançamento</button>
    </form>
    {status && <p role="status">{status}</p>}
    {data.entries.map(e => <div className={styles.metric} key={e._id}><div className={styles.row}>
      <span>{e.day} · {e.description}</span><b>{e.kind === "expense" ? "−" : "+"}{currency.format(e.amountCents / 100)}</b>
      {e.source === "asaas" ? <small>Asaas</small> : <button type="button" onClick={() => void erase(e._id)}>Excluir</button>}
    </div></div>)}
    <small>Lançamentos Asaas aparecem quando a integração financeira está habilitada.</small>
  </section>;
}
