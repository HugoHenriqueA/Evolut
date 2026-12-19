"use client";

import Image from "next/image";
import { useEffect, useRef, type ReactNode } from "react";
import styles from "./auth-arrival.module.css";

type Props = {
  mode: "sign-in" | "sign-up";
  children: ReactNode;
};

export default function AuthArrival({ mode, children }: Props) {
  const card = useRef<HTMLElement>(null);
  const previousMode = useRef(mode);

  useEffect(() => {
    if (previousMode.current === mode) return;
    previousMode.current = mode;
    const heading = card.current?.querySelector("h1");
    heading?.setAttribute("tabindex", "-1");
    heading?.focus();
  }, [mode]);

  return (
    <main className={`evolut-auth-screen ${styles.arrival}`}>
      <div className={styles.brand}>
        <span className={styles.mark}>
          <Image src="/favicon/evolut.svg" alt="" width={54} height={54} unoptimized />
        </span>
        <span className={styles.wordmark}>Evolut Fit</span>
      </div>
      <section
        key={mode}
        ref={card}
        className={`evolut-auth-card ${styles.card}`}
        data-mode={mode}
        aria-label={mode === "sign-up" ? "Criar conta" : "Acessar sua conta"}
      >
        {children}
      </section>
    </main>
  );
}
