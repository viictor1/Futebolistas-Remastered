import type { Metadata, Viewport } from "next";

import { getEnv } from "@/server/env";

import "./globals.css";

// Força o tema claro mesmo com o modo escuro do navegador/celular ligado (ver docs/decisoes/site-publico.md).
export const viewport: Viewport = { colorScheme: "only light" };

// Todas as páginas são renderizadas por requisição: a CSP usa um nonce novo a cada resposta,
// e matérias agendadas precisam aparecer na hora certa (ver DECISIONS.md).
export const dynamic = "force-dynamic";

export function generateMetadata(): Metadata {
  return {
    metadataBase: new URL(getEnv().APP_URL),
    title: { default: "Futebolistas", template: "%s | Futebolistas" },
    description: "Jornalismo sobre a política do futebol feminino brasileiro.",
    openGraph: { siteName: "Futebolistas", locale: "pt_BR", type: "website" },
  };
}

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="pt-BR" className="h-full antialiased">
      <body className="flex min-h-full flex-col bg-white text-neutral-900">{children}</body>
    </html>
  );
}
