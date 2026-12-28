import type { Metadata } from "next";
import type { ReactNode } from "react";
import { ThemeBackground } from "@/components/theme/ThemeBackground";
import "./globals.css";

export const metadata: Metadata = {
  title: "Nosso Racha",
  description: "Gestão de racha com dados reais.",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="pt-BR">
      <body>
        <ThemeBackground />
        {children}
      </body>
    </html>
  );
}
