import type { Metadata } from "next";
import SupportCenter from "@/components/support-center";

export const metadata: Metadata = { title: "Central de Ajuda | Evolut Fit", robots: { index: false, follow: false } };

export default function HelpPage() {
  return <><a href="/" style={{ display: "block", padding: 12 }}>← Voltar ao Evolut Fit</a><SupportCenter /></>;
}
