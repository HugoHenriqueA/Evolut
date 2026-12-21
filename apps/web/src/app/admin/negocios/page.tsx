import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { api } from "@app-mobile/backend/convex/_generated/api";
import { fetchAuthQuery, isAuthenticated } from "@/lib/auth-server";
import BusinessCenter from "./business-center";

export const metadata: Metadata = { title: "Central de negócios", robots: { index: false, follow: false } };

export default async function BusinessPage() {
  if (!await isAuthenticated() || !await fetchAuthQuery(api.usage.adminAccess)) redirect("/admin/entrar?destino=negocios");
  return <BusinessCenter />;
}
