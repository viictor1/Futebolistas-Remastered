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
    <article className="mx-auto flex w-full max-w-4xl flex-col bg-site-box shadow-[0_5px_10px_5px_rgba(0,0,0,0.1)] sm:flex-row">
      {article.coverUrl && (
        <figure className="flex-none sm:w-80">
          {/* eslint-disable-next-line @next/next/no-img-element -- next/image usa style inline, bloqueado pela CSP */}
          <img src={article.coverUrl} alt="" className="h-full w-full object-cover" />
        </figure>
      )}

      <div className="flex flex-1 flex-col gap-4 p-6 sm:p-8">
        <header className="flex flex-col gap-2">
          <h1 className="text-2xl font-bold leading-tight tracking-wide sm:text-3xl">{article.title}</h1>
          <p className="text-lg text-site-text">{article.summary}</p>
          <p className="text-sm text-site-text">
            Por {article.authorName} ·{" "}
            <time dateTime={article.publishedAt.toISOString()}>{formatPublicDate(article.publishedAt)}</time>
          </p>
        </header>

        <div className="article-body" dangerouslySetInnerHTML={{ __html: bodyHtml }} />
      </div>
    </article>
  );
}
