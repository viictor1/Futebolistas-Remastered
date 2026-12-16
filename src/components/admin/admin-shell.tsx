import Link from "next/link";
import type { ReactNode } from "react";

import { Button } from "@/components/ui/form";

export function AdminShell({
  userName,
  logoutAction,
  children,
}: {
  userName: string;
  logoutAction: () => Promise<void>;
  children: ReactNode;
}) {
  return (
    <div className="min-h-full bg-neutral-50">
      <header className="border-b border-neutral-200 bg-white">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center gap-x-6 gap-y-2 px-4 py-3">
          <Link href="/admin" className="font-serif text-lg font-bold">
            Futebolistas · Painel
          </Link>
          <nav aria-label="Painel" className="flex gap-4 text-sm">
            <Link href="/admin" className="hover:underline">
              Matérias
            </Link>
            <Link href="/admin/secoes" className="hover:underline">
              Seções
            </Link>
            <Link href="/" className="hover:underline">
              Ver site
            </Link>
          </nav>
          <div className="ml-auto flex items-center gap-3 text-sm">
            <span className="text-neutral-600">{userName}</span>
            <form action={logoutAction}>
              <Button type="submit" variant="secondary">
                Sair
              </Button>
            </form>
          </div>
        </div>
      </header>
      <main className="mx-auto max-w-5xl px-4 py-8">{children}</main>
    </div>
  );
}
