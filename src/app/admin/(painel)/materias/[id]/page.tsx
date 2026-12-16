import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import {
  deleteArticleAction,
  previewMarkdownAction,
  publishArticleAction,
  unpublishArticleAction,
  updateArticleAction,
} from "@/app/admin/actions/articles";
import { ArticleForm } from "@/components/admin/article-form";
import { CoverField } from "@/components/admin/cover-field";
import { ConfirmDeleteForm } from "@/components/admin/confirm-delete-form";
import { PublishControls } from "@/components/admin/publish-controls";
import { StatusBadge } from "@/components/admin/status-badge";
import { articleDisplayStatus } from "@/lib/article-status";
import { formatDateTimeLocal } from "@/lib/dates";
import { getArticleForAdmin } from "@/server/articles/service";
import { requireAdminPage } from "@/server/auth/current-session";
import { listSections } from "@/server/sections/service";

export const metadata: Metadata = { title: "Editar matéria" };

export default async function EditArticlePage({ params }: PageProps<"/admin/materias/[id]">) {
  await requireAdminPage();
  const { id } = await params;
  const [article, sections] = await Promise.all([getArticleForAdmin(id), listSections()]);
  if (!article) notFound();

  const status = articleDisplayStatus(article.status, article.publishedAt);

  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-wrap items-center gap-3">
        <h1 className="font-serif text-2xl font-bold">Editar matéria</h1>
        <StatusBadge status={status} />
        {status.kind === "publicada" && (
          <Link href={`/materias/${article.slug}`} className="text-sm underline">
            Ver no site
          </Link>
        )}
      </div>

      <PublishControls
        id={article.id}
        isPublished={article.status === "publicada"}
        publishAction={publishArticleAction}
        unpublishAction={unpublishArticleAction}
      />

      <ArticleForm
        action={updateArticleAction}
        previewAction={previewMarkdownAction}
        coverField={<CoverField initialUrl={article.coverUrl ?? ""} />}
        sections={sections.map(({ id: sectionId, name }) => ({ id: sectionId, name }))}
        submitLabel="Salvar"
        initial={{
          id: article.id,
          title: article.title,
          slug: article.slug,
          summary: article.summary,
          body: article.body,
          sectionId: article.sectionId,
          coverUrl: article.coverUrl ?? "",
          publishedAt: article.publishedAt ? formatDateTimeLocal(article.publishedAt) : "",
        }}
      />

      <section className="flex flex-col gap-2 border-t border-neutral-200 pt-6">
        <h2 className="font-medium">Excluir matéria</h2>
        <ConfirmDeleteForm action={deleteArticleAction} id={article.id} itemLabel="esta matéria" />
      </section>
    </div>
  );
}
