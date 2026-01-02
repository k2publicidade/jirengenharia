import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "SaaS - Ar Condicionado",
  description: "Sistema de gestão operacional para soluções em ar condicionado",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="pt-BR">
      <body>
        {children}
      </body>
    </html>
  );
}
