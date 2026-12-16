import Link from "next/link";
import type { ReactNode } from "react";

export function SiteShell({ sections, children }: { sections: { name: string; slug: string }[]; children: ReactNode }) {
  return (
    <div className="flex min-h-full flex-1 flex-col">
      <header className="border-b border-neutral-200">
        <div className="mx-auto flex max-w-5xl flex-col gap-3 px-4 py-5 sm:flex-row sm:items-baseline sm:justify-between">
          <Link href="/" className="font-serif text-3xl font-bold tracking-tight">
            Futebolistas
          </Link>
          {sections.length > 0 && (
            <nav aria-label="Seções">
              <ul className="flex flex-wrap gap-x-4 gap-y-1 text-sm">
                {sections.map((section) => (
                  <li key={section.slug}>
                    <Link href={`/secoes/${section.slug}`} className="hover:underline">
                      {section.name}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          )}
        </div>
      </header>
      <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-10">{children}</main>
      <footer className="border-t border-neutral-200">
        <div className="mx-auto max-w-5xl px-4 py-6 text-sm text-neutral-500">
          Futebolistas · Jornalismo sobre a política do futebol feminino brasileiro.
        </div>
      </footer>
    </div>
  );
}
