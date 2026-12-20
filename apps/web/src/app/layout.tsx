import type { Metadata, Viewport } from "next";
import "../index.css";

import { getToken } from "@/lib/auth-server";
import Providers from "@/components/providers";
import PwaRegistration from "@/components/pwa-registration";

export const viewport: Viewport = {
  viewportFit: "cover",
};

export const metadata: Metadata = {
  title: "Evolut Fit",
  description: "Registre, acompanhe, compare e evolua.",
  icons: {
    icon: [{ url: "/favicon/evolut.svg", type: "image/svg+xml" }, { url: "/favicon.ico", sizes: "32x32" }],
    apple: "/favicon/apple-touch-icon.png",
  },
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
