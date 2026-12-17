import type { Metadata } from "next";
import "../index.css";

import { getToken } from "@/lib/auth-server";
import Providers from "@/components/providers";
import PwaRegistration from "@/components/pwa-registration";

export const metadata: Metadata = {
  title: "Evolut",
  description: "Registre, acompanhe, compare e evolua.",
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const token = await getToken();

  return (
    <html lang="pt-BR" suppressHydrationWarning>
      <body className="antialiased">
        <PwaRegistration />
        <Providers initialToken={token}>{children}</Providers>
      </body>
    </html>
  );
}
