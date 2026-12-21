import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { api } from "@app-mobile/backend/convex/_generated/api";
import { fetchAuthQuery, isAuthenticated } from "@/lib/auth-server";
import ConversionDashboard from "./dashboard";

export const metadata: Metadata = { robots: { index: false, follow: false } };

export default async function ConversionPage() {
  if (!await isAuthenticated()) notFound();
  const allowed = await fetchAuthQuery(api.usage.adminAccess);
  if (!allowed) notFound();
  return <ConversionDashboard />;
}
