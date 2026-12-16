import type { Metadata } from "next";
import Link from "next/link";

import { ArticleTable } from "@/components/admin/article-table";
import { articleDisplayStatus } from "@/lib/article-status";
import { formatPublicDate } from "@/lib/dates";
import { adminStatusFilterSchema } from "@/server/articles/schema";
import { listArticlesForAdmin } from "@/server/articles/service";
import { requireAdminPage } from "@/server/auth/current-session";

export const metadata: Metadata = { title: "Matérias" };

const FILTERS = [
  { label: "Todas", value: undefined },
  { label: "Rascunhos", value: "rascunho" },
  { label: "Publicadas", value: "publicada" },
] as const;

export default async function AdminArticlesPage({ searchParams }: PageProps<"/admin">) {
  await requireAdminPage();
  // Valor desconhecido no filtro vira "todas", sem erro.
  const status = adminStatusFilterSchema.parse((await searchParams).status);
  const now = new Date();
  const articles = await listArticlesForAdmin({ status });

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-serif text-2xl font-bold">Matérias</h1>
        <Link
          href="/admin/materias/nova"
          className="rounded bg-neutral-900 px-4 py-2 text-sm font-medium text-white hover:bg-neutral-700"
        >
          Nova matéria
        </Link>
      </div>

      <nav aria-label="Filtrar por status" className="flex gap-2 text-sm">
        {FILTERS.map((filter) => {
          const active = filter.value === status;
          return (
            <Link
              key={filter.label}
              href={filter.value ? `/admin?status=${filter.value}` : "/admin"}
              aria-current={active ? "page" : undefined}
              className={`rounded-full px-3 py-1 ring-1 ring-inset ${active ? "bg-neutral-900 text-white ring-neutral-900" : "ring-neutral-300 hover:bg-neutral-100"}`}
            >
              {filter.label}
            </Link>
          );
        })}
      </nav>

      <ArticleTable
        articles={articles.map((article) => ({
          id: article.id,
          title: article.title,
          sectionName: article.sectionName,
          status: articleDisplayStatus(article.status, article.publishedAt, now),
          date: article.publishedAt ? formatPublicDate(article.publishedAt) : "—",
        }))}
      />
    </div>
  );
}
