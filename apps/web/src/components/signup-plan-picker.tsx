"use client";

import { useState } from "react";
import { launchOffer, paidPlans, planPrice } from "@/lib/plans";
import styles from "./auth-form.module.css";
import { trackConversion } from "@/lib/conversion-analytics";

const signupPlans = [
  { id: "free", name: "Gratuito", price: `${planPrice(0)} · sem cartão` },
  { id: "launch", name: "Plus no lançamento", price: `${planPrice(launchOffer.price)} no total por ${launchOffer.months} meses` },
  ...paidPlans.map((plan) => ({ id: plan.name, name: plan.name, price: `${planPrice(plan.monthly)} por mês` })),
];

export default function SignupPlanPicker({ onFree, requiresEmail = true }: {
  onFree: () => void;
  requiresEmail?: boolean;
}) {
  const [selected, setSelected] = useState("free");

  return (
    <div className={styles.formWrap}>
      <span className={styles.eyebrow}>SUA CONTA EVOLUT FIT</span>
      <h1>Escolha seu plano</h1>
      <p className={styles.intro}>Comece no Gratuito ou conheça as opções pagas.</p>
      <fieldset className={styles.signupPlans}>
        <legend className="sr-only">Planos do Evolut Fit</legend>
        {signupPlans.map((plan) => (
          <label key={plan.id}>
            <input type="radio" name="signup-plan" checked={selected === plan.id} onChange={() => {
              setSelected(plan.id);
              if (plan.id === "launch") trackConversion("launch_selected");
            }} />
            <span><strong>{plan.name}</strong><span>{plan.price}</span></span>
          </label>
        ))}
      </fieldset>
      {selected === "free" ? (
        <p className={styles.intro}>{requiresEmail ? "A próxima etapa é confirmar seu e-mail." : "As boas-vindas são a próxima etapa."}</p>
      ) : (
        <div className={styles.signupPlanNotice} role="status">
          {selected === "launch" && <p>Pagamento único. Depois dos {launchOffer.months} meses, você volta ao Gratuito automaticamente.</p>}
          <p>O checkout do Asaas ainda está em preparação. Você já pode continuar no Gratuito.</p>
        </div>
      )}
      <button className={styles.primary} type="button" onClick={onFree}>Continuar no Gratuito</button>
    </div>
  );
}
