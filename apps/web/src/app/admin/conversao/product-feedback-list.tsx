"use client";

import { useMutation, useQuery } from "convex/react";
import { api } from "@app-mobile/backend/convex/_generated/api";
import styles from "./dashboard.module.css";

export default function ProductFeedbackList() {
  const rows = useQuery(api.product.feedbackList);
  const review = useMutation(api.product.reviewFeedback);
  if (!rows) return null;
  return <section className={styles.card}><h2>Ideias dos usuários</h2>
    <p>Até 100 respostas recentes. O e-mail aparece quando a pessoa autoriza.</p>
    {!rows.length && <p>Nenhuma ideia recebida.</p>}
    {rows.map(row => <article className={styles.metric} key={row._id}>
      <div className={styles.row}><small>{new Date(row.createdAt).toLocaleDateString("pt-BR")} · {row.email ?? "E-mail não compartilhado"}</small>
        {row.reviewed ? <span>Revisado</span> : <button onClick={() => void review({ id: row._id }).catch(() => {})}>Marcar revisado</button>}
      </div>
      <p style={{ whiteSpace: "pre-wrap", overflowWrap: "anywhere" }}>{row.message}</p>
    </article>)}
  </section>;
}
