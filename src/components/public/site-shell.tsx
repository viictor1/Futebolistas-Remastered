import Link from "next/link";
import type { ReactNode } from "react";

import { inter, newsreader } from "@/lib/site-fonts";

import { SiteNav } from "./site-nav";

export function SiteShell({ children }: { children: ReactNode }) {
  return (
    <div
      className={`${newsreader.variable} ${inter.variable} ${inter.className} flex min-h-full flex-1 flex-col bg-paper text-ink`}
    >
      <header className="sticky top-0 z-10 border-b border-rule bg-paper/90 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-4 sm:px-8">
          <Link href="/" className="inline-block">
            <p className="font-sans text-xs uppercase tracking-wide text-accent">Elas no campo</p>
            <p className="font-serif text-2xl font-semibold">Futebolistas</p>
          </Link>
          <SiteNav />
        </div>
      </header>
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-10 sm:px-8 sm:py-14">{children}</main>
      <footer className="border-t border-rule">
        <div className="mx-auto max-w-6xl px-4 py-6 text-center font-sans text-sm text-muted sm:px-8">
          Futebolistas · Jornalismo sobre a política do futebol feminino brasileiro ·{" "}
          {new Date().getFullYear()}
        </div>
      </footer>
    </div>
  );
}
