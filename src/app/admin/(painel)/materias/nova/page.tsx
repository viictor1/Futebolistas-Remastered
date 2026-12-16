import type { Metadata } from "next";
import Link from "next/link";

import { createArticleAction, previewMarkdownAction } from "@/app/admin/actions/articles";
import { ArticleForm } from "@/components/admin/article-form";
import { CoverField } from "@/components/admin/cover-field";
import { requireAdminPage } from "@/server/auth/current-session";
import { listSections } from "@/server/sections/service";

export const metadata: Metadata = { title: "Nova matéria" };

export default async function NewArticlePage() {
  await requireAdminPage();
  const sections = await listSections();

  return (
    <div className="flex flex-col gap-6">
      <h1 className="font-serif text-2xl font-bold">Nova matéria</h1>
      {sections.length === 0 ? (
        <p className="text-neutral-700">
          Crie uma seção antes de escrever a primeira matéria.{" "}
          <Link href="/admin/secoes/nova" className="underline">
            Criar seção
          </Link>
        </p>
      ) : (
        <ArticleForm
          action={createArticleAction}
          previewAction={previewMarkdownAction}
          coverField={<CoverField initialUrl="" />}
          sections={sections.map(({ id, name }) => ({ id, name }))}
          submitLabel="Salvar rascunho"
        />
      )}
    </div>
  );
}
