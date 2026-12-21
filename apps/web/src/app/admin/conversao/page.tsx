import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { api } from "@app-mobile/backend/convex/_generated/api";
import { fetchAuthQuery, isAuthenticated } from "@/lib/auth-server";
import ConversionDashboard from "./dashboard";

export const metadata: Metadata = { robots: { index: false, follow: false } };

export default async function ConversionPage() {
  if (!await isAuthenticated()) redirect("/admin/entrar?destino=conversao");
  const allowed = await fetchAuthQuery(api.usage.adminAccess);
  if (!allowed) redirect("/admin/entrar?destino=conversao");
  return <ConversionDashboard />;
}
