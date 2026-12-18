"use client";

import { useEffect, useRef } from "react";
import { ArrowRight, Check } from "lucide-react";
import styles from "./auth-form.module.css";

export default function AccountWelcome({ name, onContinue }: { name: string; onContinue: () => void }) {
  const heading = useRef<HTMLHeadingElement>(null);
  const continueRef = useRef(onContinue);
  continueRef.current = onContinue;

  useEffect(() => {
    heading.current?.focus();
    const timer = window.setTimeout(() => continueRef.current(), 3500);
    return () => window.clearTimeout(timer);
  }, []);

  return (
    <main className="evolut-auth-screen">
      <div className="evolut-auth-brand" aria-label="Evolut Fit">
        <span className="brand-mark" aria-hidden="true" />
        <span className="brand-name">EVOLUT FIT</span>
      </div>
      <section className={`${styles.welcomeCard} ${styles.welcomeEnter}`}>
        <div className={styles.welcomeArt} aria-hidden="true">
          <span className={styles.welcomeCheck}><Check size={30} strokeWidth={2.5} /></span>
        </div>
        <p className={styles.eyebrow}>CONTA CRIADA COM SUCESSO</p>
        <h1 ref={heading} tabIndex={-1}>Seja bem-vindo ao Evolut Fit, {name}!</h1>
        <p className={styles.intro}>Vamos conhecer suas preferências para preparar sua experiência.</p>
        <button type="button" className={styles.welcomeButton} onClick={onContinue}>
          Ir para as etapas <ArrowRight size={17} aria-hidden="true" />
        </button>
      </section>
    </main>
  );
}
