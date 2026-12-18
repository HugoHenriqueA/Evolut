import type { Metadata } from "next";
import styles from "@/components/auth-form.module.css";

export const metadata: Metadata = {
  title: "Confirme seu e-mail | Evolut Fit",
  referrer: "no-referrer",
  robots: { index: false, follow: false },
};

type SearchParams = { token?: string; error?: string; status?: string };

export default async function ConfirmEmailPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const { token, error, status } = await searchParams;
  const validLink = !error && typeof token === "string" && /^[\w-]+\.[\w-]+\.[\w-]+$/.test(token);
  const confirmed = !error && status === "ok";
  const confirmationQuery = validLink && token
    ? new URLSearchParams({ token, callbackURL: "/confirmar-email?status=ok" })
    : null;

  return (
    <main className="evolut-auth-screen">
      <section className="evolut-auth-card">
        <div className={styles.formWrap}>
          <span className={styles.eyebrow}>SUA CONTA EVOLUT FIT</span>
          <h1>{confirmed ? "E-mail confirmado" : "Confirme seu e-mail"}</h1>
          <p className={styles.intro}>
            {confirmationQuery
              ? "Se você solicitou este link, confirme o endereço usado na sua conta do Evolut Fit."
              : confirmed
                ? "Agora você pode entrar com seu e-mail e sua senha."
                : "Este link é inválido ou expirou. Volte ao login para solicitar outro."}
          </p>
          {confirmationQuery ? (
            <a className={styles.primary} href={`/api/auth/verify-email?${confirmationQuery}`} rel="noreferrer">Confirmar meu e-mail</a>
          ) : (
            <a className={styles.primary} href="/">Voltar ao login</a>
          )}
        </div>
      </section>
    </main>
  );
}
