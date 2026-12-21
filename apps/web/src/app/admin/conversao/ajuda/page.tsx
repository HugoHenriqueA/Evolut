import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { api } from "@app-mobile/backend/convex/_generated/api";
import { fetchAuthQuery, isAuthenticated } from "@/lib/auth-server";
import SupportCenter from "@/components/support-center";

export const metadata: Metadata = { robots: { index: false, follow: false }, title: "Atendimento | Evolut Fit" };

export default async function AdminHelpPage() {
  if (!await isAuthenticated() || !await fetchAuthQuery(api.usage.adminAccess)) redirect("/admin/entrar?destino=ajuda");
  return <><a href="/admin/conversao" style={{ display: "block", padding: 12 }}>← Painel administrativo</a><SupportCenter admin /></>;
}
