import type { Metadata } from "next";

import { createSectionAction } from "@/app/admin/actions/sections";
import { SectionForm } from "@/components/admin/section-form";
import { requireAdminPage } from "@/server/auth/current-session";

export const metadata: Metadata = { title: "Nova seção" };

export default async function NewSectionPage() {
  await requireAdminPage();
  return (
    <div className="flex flex-col gap-6">
      <h1 className="font-serif text-2xl font-bold">Nova seção</h1>
      <SectionForm action={createSectionAction} submitLabel="Criar seção" />
    </div>
  );
}
