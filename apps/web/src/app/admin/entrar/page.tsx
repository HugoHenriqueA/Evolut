import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { api } from "@app-mobile/backend/convex/_generated/api";
import { fetchAuthQuery, isAuthenticated } from "@/lib/auth-server";
import AuthArrival from "@/components/auth-arrival";
import AuthForm from "@/components/auth-form";
import SwitchAdminAccount from "./switch-account";

export const metadata: Metadata = { title: "Acesso administrativo", robots: { index: false, follow: false } };

export default async function AdminSignInPage({ searchParams }: {
  searchParams: Promise<{ destino?: string }>;
}) {
  const { destino } = await searchParams;
  const target = destino === "ajuda" ? "/admin/conversao/ajuda"
    : destino === "conversao" ? "/admin/conversao" : "/admin/negocios";
  const signedIn = await isAuthenticated();
  if (signedIn && await fetchAuthQuery(api.usage.adminAccess)) redirect(target);
  return <AuthArrival mode="sign-in">
    {signedIn ? <SwitchAdminAccount /> : <>
      <p>Entre com a conta autorizada para acessar a área administrativa.</p>
      <AuthForm mode="sign-in" afterSignIn={target} />
    </>}
  </AuthArrival>;
}
