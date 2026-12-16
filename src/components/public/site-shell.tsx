import Link from "next/link";
import type { ReactNode } from "react";

import { bebasNeue, poppins } from "@/lib/site-fonts";

export function SiteShell({ children }: { children: ReactNode }) {
  return (
    <div className={`${poppins.variable} ${bebasNeue.variable} ${poppins.className} flex min-h-full flex-1 flex-col bg-site-bg`}>
      <header>
        <div className="relative px-4 pb-2 pt-5 sm:px-8">
          <div className="absolute right-4 top-0 flex flex-col items-end gap-2 sm:right-8">
            <div className="h-[110px] w-[10px] bg-black" />
            <p className="w-[170px] text-right text-sm font-bold leading-tight">
              SITE FOCADO NO
              <br />
              FUTEBOL FEMININO
            </p>
          </div>
          <Link href="/" className="inline-block">
            <p className="text-lg font-semibold tracking-wide underline">ELAS NO CAMPO</p>
            <p className={`${bebasNeue.className} text-6xl leading-none sm:text-7xl`}>FUTEBOLISTAS</p>
          </Link>
          <hr className="mt-2 border-black" style={{ borderTopWidth: 3 }} />
        </div>
        <nav className="bg-site-stripe">
          <ul className="flex flex-wrap justify-center text-sm font-bold tracking-wide text-white">
            <li>
              <Link href="/" className="inline-block px-5 py-4 transition-colors hover:bg-white/10">
                HOME
              </Link>
            </li>
            <li>
              <Link href="/historia" className="inline-block px-5 py-4 transition-colors hover:bg-white/10">
                HISTÓRIA
              </Link>
            </li>
          </ul>
        </nav>
      </header>
      <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-10">{children}</main>
      <footer className="bg-site-stripe">
        <div className="mx-auto max-w-5xl px-4 py-6 text-sm text-white/70">
          Futebolistas · Jornalismo sobre a política do futebol feminino brasileiro.
        </div>
      </footer>
    </div>
  );
}
