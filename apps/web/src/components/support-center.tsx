"use client";

import { useState } from "react";
import { useConvexAuth, useMutation, useQuery } from "convex/react";
import type { Id } from "@app-mobile/backend/convex/_generated/dataModel";
import { api } from "@app-mobile/backend/convex/_generated/api";
import styles from "./support-center.module.css";

const labels = { waiting: "Aguardando atendimento", answered: "Respondido", closed: "Encerrado" };
const date = new Intl.DateTimeFormat("pt-BR", { dateStyle: "short", timeStyle: "short", timeZone: "America/Sao_Paulo" });

export default function SupportCenter({ admin = false }: { admin?: boolean }) {
  const { isAuthenticated, isLoading } = useConvexAuth();
  const mine = useQuery(api.support.mine, !admin && isAuthenticated ? {} : "skip");
  const inbox = useQuery(api.support.inbox, admin && isAuthenticated ? {} : "skip");
  const [selected, setSelected] = useState<Id<"supportTickets"> | null>(null);
  const thread = useQuery(api.support.thread, selected && isAuthenticated ? { id: selected } : "skip");
  const create = useMutation(api.support.create);
  const reply = useMutation(api.support.reply);
  const close = useMutation(api.support.close);
  const [subject, setSubject] = useState("");
  const [text, setText] = useState("");
  const [response, setResponse] = useState("");
  const [status, setStatus] = useState("");
  const [busy, setBusy] = useState(false);
  async function openTicket() {
    if (!subject.trim() || !text.trim() || busy) return;
    setBusy(true); setStatus("");
    try {
      const id = await create({ subject, text });
      setSelected(id); setSubject(""); setText(""); setStatus("Chamado enviado.");
    } catch { setStatus("Não foi possível enviar. Confira os dados ou tente mais tarde."); }
    finally { setBusy(false); }
  }
  async function sendReply() {
    if (!selected || !response.trim() || busy) return;
    setBusy(true); setStatus("");
    try { await reply({ id: selected, text: response, asAdmin: admin }); setResponse(""); setStatus("Resposta enviada."); }
    catch { setStatus("Não foi possível responder. Aguarde um instante e tente novamente."); }
    finally { setBusy(false); }
  }
  async function closeTicket() {
    if (!selected || busy) return;
    setBusy(true); setStatus("");
    try { await close({ id: selected, asAdmin: admin }); setStatus("Chamado encerrado."); }
    catch { setStatus("Não foi possível encerrar."); }
    finally { setBusy(false); }
  }
  const list = admin ? inbox : mine;
  if (isLoading) return <p>Carregando…</p>;
  if (!isAuthenticated) return <p>Entre na sua conta para acessar a ajuda. <a href="/">Ir ao login</a></p>;
  if (list === null) return <p>Esta área exige uma conta com e-mail verificado.</p>;
  if (list === undefined) return <p>Carregando chamados…</p>;
  return <section className={styles.center}>
    <h1>{admin ? "Atendimento" : "Central de Ajuda"}</h1>
    <p>{admin ? "Responda aos chamados recebidos. Os usuários veem as respostas na Central de Ajuda." : "Envie uma dúvida e acompanhe as respostas da equipe por aqui."}</p>
    {!admin && !selected && <form onSubmit={e => { e.preventDefault(); void openTicket(); }}>
      <h2>Abrir chamado</h2>
      <label>Assunto<input required maxLength={100} value={subject} onChange={e => setSubject(e.target.value)} placeholder="Ex.: dificuldade para entrar" /></label>
      <label>Mensagem<textarea required maxLength={2000} rows={4} value={text} onChange={e => setText(e.target.value)} /></label>
      <small>Seu e-mail da conta acompanha o chamado. Evite senhas e dados de saúde.</small>
      <button disabled={busy || !subject.trim() || !text.trim()}>Enviar chamado</button>
    </form>}
    <div className={styles.layout}>
      <div><h2>{admin ? "Caixa de entrada" : "Meus chamados"}</h2>
        {!list.length && <p>Nenhum chamado ainda.</p>}
        {list.map(item => <button className={styles.ticket} key={item._id} aria-pressed={selected === item._id}
          onClick={() => { setSelected(item._id); setResponse(""); setStatus(""); }}>
          <strong>{item.subject}</strong><span>{labels[item.status]} · {date.format(item.updatedAt)}</span>
          {admin && <span>{item.email}</span>}
        </button>)}
      </div>
      {selected && <div className={styles.thread}>
        <button type="button" onClick={() => { setSelected(null); setStatus(""); }}>Voltar à lista</button>
        {thread === undefined ? <p>Carregando conversa…</p> : !thread ? <p>Chamado indisponível.</p> : <>
          <h2>{thread.ticket.subject}</h2><p>{labels[thread.ticket.status]}</p>
          {thread.messages.map(m => <article className={styles.message} key={m._id}>
            <small>{m.author === "admin" ? "Equipe Evolut" : "Usuário"} · {date.format(m.createdAt)}</small>
            <p>{m.text}</p>
          </article>)}
          {thread.ticket.messageCount < 100 ? <form onSubmit={e => { e.preventDefault(); void sendReply(); }}>
            <label>{thread.ticket.status === "closed" ? "Reabrir com uma resposta" : "Responder"}
              <textarea required maxLength={2000} rows={3} value={response} onChange={e => setResponse(e.target.value)} />
            </label>
            <button disabled={busy || !response.trim()}>Enviar resposta</button>
          </form> : <p>Limite de mensagens atingido. Abra um novo chamado.</p>}
          {thread.ticket.status !== "closed" && <button type="button" disabled={busy} onClick={() => void closeTicket()}>Encerrar chamado</button>}
        </>}
      </div>}
    </div>
    {status && <p role="status">{status}</p>}
  </section>;
}
