import Link from "next/link";
import type { ReactNode } from "react";

import { bebasNeue, poppins } from "@/lib/site-fonts";

export function SiteShell({ children }: { children: ReactNode }) {
  return (
    <div className={`${poppins.variable} ${bebasNeue.variable} ${poppins.className} flex min-h-full flex-1 flex-col bg-site-bg`}>
      <header>
        <div className="px-4 pb-2 pt-5 sm:px-8">
          <div className="flex items-start justify-between gap-4">
            <Link href="/" className="inline-block min-w-0">
              <p className="text-lg font-semibold tracking-wide underline">ELAS NO CAMPO</p>
              <p className={`${bebasNeue.className} text-6xl leading-none sm:text-7xl`}>FUTEBOLISTAS</p>
            </Link>
            <div className="hidden flex-col items-end gap-2 pt-1 sm:flex">
              <div className="h-[60px] w-[10px] bg-black sm:h-[70px]" />
              <p className="w-[170px] text-right text-sm font-bold leading-tight">FUTEBOL FEMININO</p>
            </div>
          </div>
          <hr className="mt-2 border-black border-t-[3px]" />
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
      <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-6 sm:py-10">{children}</main>
      <footer className="bg-site-stripe">
        <div className="mx-auto max-w-5xl px-4 py-6 text-center text-sm text-white/70">
          Futebolistas · Jornalismo sobre a política do futebol feminino brasileiro.
        </div>
      </footer>
    </div>
  );
}
