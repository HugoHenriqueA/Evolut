import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, ArrowRight, Check } from "lucide-react";
import { launchOffer, paidPlans, planPrice } from "@/lib/plans";
import styles from "./plans.module.css";
import TrackPlans from "@/components/track-plans";
import ConversionFeedback from "@/components/conversion-feedback";

export const metadata: Metadata = {
  title: "Planos e preços | Evolut Fit",
  description: "Veja os planos Gratuito, Essencial e Plus e a oferta de lançamento do Evolut Fit.",
};

const freeBenefits = [
  "Registro de refeições, água e peso",
  "Diário do dia",
  "Biblioteca de exercícios e treinos básicos",
];

function Benefits({ items }: { items: readonly string[] }) {
  return (
    <ul className={styles.benefits}>
      {items.map((item) => (
        <li key={item}><Check size={17} aria-hidden="true" /><span>{item}</span></li>
      ))}
    </ul>
  );
}

export default function PlansPage() {
  return (
    <main className={styles.page}>
      <TrackPlans />
      <div className={styles.container}>
        <header className={styles.header}>
          <strong>EVOLUT FIT</strong>
          <Link href="/" className={styles.back}><ArrowLeft size={16} aria-hidden="true" /> Voltar ao app</Link>
        </header>

        <section className={styles.offer} aria-labelledby="launch-title">
          <div>
            <p className={styles.label}>Oferta de lançamento</p>
            <h1 id="launch-title">{launchOffer.months} meses de Plus por <span>{planPrice(launchOffer.price)}</span></h1>
            <p className={styles.lead}>Acesso a todos os recursos por {launchOffer.months} meses com um único pagamento de {planPrice(launchOffer.price)}.</p>
            <p>Ao fim do período, sua conta volta ao Gratuito automaticamente. Você pode assinar um plano quando quiser.</p>
            <p className={styles.availability} role="status">Pagamentos em breve. O cadastro gratuito já está disponível.</p>
            <a href="#comparar-planos" className={styles.button}>Comparar planos <ArrowRight size={17} aria-hidden="true" /></a>
          </div>
        </section>

        <section className={styles.comparison} aria-labelledby="comparar-planos">
          <h2 id="comparar-planos">Veja o que cada plano inclui</h2>
          <div className={styles.grid}>
            <article className={styles.card}>
              <h3>Gratuito</h3>
              <p>O básico para acompanhar sua rotina.</p>
              <div className={styles.prices}>
                <p><strong>{planPrice(0)}</strong> <span>sempre</span></p>
                <p>Cadastro sem cartão.</p>
              </div>
              <Benefits items={freeBenefits} />
              <Link href={{ pathname: "/", query: { cadastro: "1" } }} className={styles.button}>
                Começar grátis <ArrowRight size={17} aria-hidden="true" />
              </Link>
            </article>
            {paidPlans.map((plan) => (
              <article className={styles.card} key={plan.name}>
                <h3>{plan.name}</h3>
                <p>{plan.summary}</p>
                <div className={styles.prices}>
                  <p><strong>{planPrice(plan.monthly)}</strong> <span>por mês</span></p>
                  <p>ou <b>{planPrice(plan.yearly)}</b> por ano, em um pagamento anual.</p>
                </div>
                <Benefits items={plan.benefits} />
                <p className={styles.paidStatus}>Assinaturas em breve</p>
              </article>
            ))}
          </div>
          <p className={styles.terms}>
            Os planos mensal e anual serão renovados conforme o ciclo escolhido ao assinar.
            A oferta de lançamento termina após {launchOffer.months} meses, sem renovação automática.
          </p>
        </section>
        <ConversionFeedback plans />
      </div>
    </main>
  );
}
