import type { Metadata } from "next";
import Link from "next/link";

import { SectionList } from "@/components/admin/section-list";
import { requireAdminPage } from "@/server/auth/current-session";
import { listSections } from "@/server/sections/service";

export const metadata: Metadata = { title: "Seções" };

export default async function SectionsPage() {
  await requireAdminPage();
  const sections = await listSections();
  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center justify-between">
        <h1 className="font-serif text-2xl font-bold">Seções</h1>
        <Link href="/admin/secoes/nova" className="rounded bg-neutral-900 px-4 py-2 text-sm font-medium text-white hover:bg-neutral-700">
          Nova seção
        </Link>
      </div>
      <SectionList sections={sections} />
    </div>
  );
}
