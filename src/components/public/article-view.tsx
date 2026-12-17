import Link from "next/link";

import { formatPublicDate } from "@/lib/dates";

export type ArticleViewData = {
  title: string;
  summary: string;
  coverUrl: string | null;
  publishedAt: Date;
  authorName: string;
};

/**
 * Página da matéria. Título e resumo são texto (o React escapa). `bodyHtml` precisa vir do
 * renderizador de Markdown sanitizado (`renderMarkdown`), nunca de outra fonte.
 */
export function ArticleView({ article, bodyHtml }: { article: ArticleViewData; bodyHtml: string }) {
  return (
    <article className="mx-auto flex max-w-3xl flex-col gap-8">
      <header className="flex flex-col gap-4">
        <p className="font-sans text-sm uppercase tracking-wide text-accent">
          <time dateTime={article.publishedAt.toISOString()}>{formatPublicDate(article.publishedAt)}</time>
          {" · "}
          {article.authorName}
        </p>
        <h1 className="text-balance font-serif text-4xl font-semibold leading-tight sm:text-5xl">
          {article.title}
        </h1>
        <p className="text-pretty font-sans text-lg text-muted">{article.summary}</p>
      </header>

      {article.coverUrl && (
        <figure className="-mx-4 sm:mx-0">
          {/* eslint-disable-next-line @next/next/no-img-element -- next/image usa style inline, bloqueado pela CSP */}
          <img src={article.coverUrl} alt="" className="aspect-video w-full object-cover" />
        </figure>
      )}

      <div className="mx-auto w-full max-w-[68ch]">
        <div className="article-body" dangerouslySetInnerHTML={{ __html: bodyHtml }} />
      </div>

      <Link href="/" className="font-sans text-sm text-accent underline underline-offset-2">
        ← Todas as matérias
      </Link>
    </article>
  );
}
