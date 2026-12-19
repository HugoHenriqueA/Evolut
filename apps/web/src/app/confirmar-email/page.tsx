import type { Metadata } from "next";
import EmailConfirmation from "@/components/email-confirmation";

export const metadata: Metadata = {
  title: "Confirme seu e-mail | Evolut Fit",
  referrer: "no-referrer",
  robots: { index: false, follow: false },
};

type SearchParams = { token?: string; error?: string; status?: string };

export default async function ConfirmEmailPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const { token, error, status } = await searchParams;
  const validToken = !error && typeof token === "string" && token.length <= 4096 &&
    /^[\w-]+\.[\w-]+\.[\w-]+$/.test(token) ? token : undefined;

  return <EmailConfirmation token={validToken} previousCallback={!error && status === "ok"} />;
}
