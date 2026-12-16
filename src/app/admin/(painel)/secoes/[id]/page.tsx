import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { deleteSectionAction, updateSectionAction } from "@/app/admin/actions/sections";
import { ConfirmDeleteForm } from "@/components/admin/confirm-delete-form";
import { SectionForm } from "@/components/admin/section-form";
import { requireAdminPage } from "@/server/auth/current-session";
import { getSectionById } from "@/server/sections/service";

export const metadata: Metadata = { title: "Editar seção" };

export default async function EditSectionPage({ params }: PageProps<"/admin/secoes/[id]">) {
  await requireAdminPage();
  const { id } = await params;
  const section = await getSectionById(id);
  if (!section) notFound();

  return (
    <div className="flex flex-col gap-8">
      <h1 className="font-serif text-2xl font-bold">Editar seção</h1>
      <SectionForm action={updateSectionAction} initial={section} submitLabel="Salvar" />
      <section className="flex flex-col gap-2 border-t border-neutral-200 pt-6">
        <h2 className="font-medium">Excluir seção</h2>
        <p className="text-sm text-neutral-600">Só é possível excluir seções sem matérias.</p>
        <ConfirmDeleteForm action={deleteSectionAction} id={section.id} itemLabel="esta seção" />
      </section>
    </div>
  );
}
