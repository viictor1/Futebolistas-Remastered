import type { Metadata } from "next";

import "./globals.css";

export const metadata: Metadata = {
  title: { default: "Futebolistas", template: "%s | Futebolistas" },
  description: "Jornalismo sobre a política do futebol feminino brasileiro.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="pt-BR" className="h-full antialiased">
      <body className="flex min-h-full flex-col bg-white text-neutral-900">{children}</body>
    </html>
  );
}
