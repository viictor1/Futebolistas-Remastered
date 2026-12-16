import type { Metadata } from "next";

import { createArticleAction, previewMarkdownAction } from "@/app/admin/actions/articles";
import { ArticleForm } from "@/components/admin/article-form";
import { CoverField } from "@/components/admin/cover-field";
import { requireAdminPage } from "@/server/auth/current-session";

export const metadata: Metadata = { title: "Nova matéria" };

export default async function NewArticlePage() {
  await requireAdminPage();

  return (
    <div className="flex flex-col gap-6">
      <h1 className="font-serif text-2xl font-bold">Nova matéria</h1>
      <ArticleForm
        action={createArticleAction}
        previewAction={previewMarkdownAction}
        coverField={<CoverField initialUrl="" />}
        submitLabel="Salvar rascunho"
      />
    </div>
  );
}
