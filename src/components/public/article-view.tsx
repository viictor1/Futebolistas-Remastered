import Link from "next/link";

import { formatPublicDate } from "@/lib/dates";

export type ArticleViewData = {
  title: string;
  summary: string;
  coverUrl: string | null;
  publishedAt: Date;
  sectionName: string;
  sectionSlug: string;
  authorName: string;
};

/**
 * Página da matéria. Título e resumo são texto (o React escapa). `bodyHtml` precisa vir do
 * renderizador de Markdown sanitizado (`renderMarkdown`), nunca de outra fonte.
 */
export function ArticleView({ article, bodyHtml }: { article: ArticleViewData; bodyHtml: string }) {
  return (
    <article className="mx-auto flex w-full max-w-3xl flex-col gap-6">
      <header className="flex flex-col gap-3">
        <p className="text-sm font-medium uppercase tracking-wide text-neutral-500">
          <Link href={`/secoes/${article.sectionSlug}`} className="hover:underline">
            {article.sectionName}
          </Link>
        </p>
        <h1 className="font-serif text-3xl font-bold leading-tight sm:text-4xl">{article.title}</h1>
        <p className="text-lg text-neutral-700">{article.summary}</p>
        <p className="text-sm text-neutral-500">
          Por {article.authorName} ·{" "}
          <time dateTime={article.publishedAt.toISOString()}>{formatPublicDate(article.publishedAt)}</time>
        </p>
      </header>

      {article.coverUrl && (
        <figure>
          {/* eslint-disable-next-line @next/next/no-img-element -- next/image usa style inline, bloqueado pela CSP */}
          <img src={article.coverUrl} alt="" className="w-full rounded object-cover" />
        </figure>
      )}

      <div className="article-body" dangerouslySetInnerHTML={{ __html: bodyHtml }} />
    </article>
  );
}
