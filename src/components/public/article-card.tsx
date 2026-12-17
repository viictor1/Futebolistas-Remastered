import Link from "next/link";

import { formatPublicDate } from "@/lib/dates";

export type ArticleCardData = {
  title: string;
  slug: string;
  summary: string;
  coverUrl: string | null;
  publishedAt: Date;
};

function CoverPlaceholder({ className }: { className: string }) {
  return (
    <div className={`flex items-center justify-center border border-rule bg-rule/20 ${className}`}>
      <span className="font-serif text-lg text-muted">Futebolistas</span>
    </div>
  );
}

export function ArticleCard({ article }: { article: ArticleCardData }) {
  return (
    <article className="group relative flex flex-col gap-3">
      {article.coverUrl ? (
        // eslint-disable-next-line @next/next/no-img-element -- next/image usa style inline, bloqueado pela CSP
        <img
          src={article.coverUrl}
          alt=""
          loading="lazy"
          className="aspect-[3/2] w-full object-cover motion-safe:transition-transform motion-safe:duration-300 motion-safe:group-hover:scale-[1.03]"
        />
      ) : (
        <CoverPlaceholder className="aspect-[3/2] w-full" />
      )}
      <div className="flex flex-col gap-1">
        <p className="font-sans text-xs uppercase tracking-wide text-accent">
          <time dateTime={article.publishedAt.toISOString()}>{formatPublicDate(article.publishedAt)}</time>
        </p>
        <h2 className="font-serif text-xl font-semibold leading-snug text-balance group-hover:underline">
          <Link href={`/materias/${article.slug}`} className="after:absolute after:inset-0">
            {article.title}
          </Link>
        </h2>
        <p className="line-clamp-3 text-pretty font-sans text-sm text-muted">{article.summary}</p>
      </div>
    </article>
  );
}

function FeaturedArticle({ article }: { article: ArticleCardData }) {
  return (
    <article className="group relative grid gap-6 sm:grid-cols-2 sm:items-center sm:gap-10">
      {article.coverUrl ? (
        // eslint-disable-next-line @next/next/no-img-element -- next/image usa style inline, bloqueado pela CSP
        <img
          src={article.coverUrl}
          alt=""
          className="aspect-video w-full object-cover motion-safe:transition-transform motion-safe:duration-300 motion-safe:group-hover:scale-[1.03]"
        />
      ) : (
        <CoverPlaceholder className="aspect-video w-full" />
      )}
      <div className="flex flex-col gap-3">
        <p className="font-sans text-xs uppercase tracking-wide text-accent">
          <time dateTime={article.publishedAt.toISOString()}>{formatPublicDate(article.publishedAt)}</time>
        </p>
        <h2 className="text-balance font-serif text-4xl font-semibold leading-tight group-hover:underline sm:text-5xl">
          <Link href={`/materias/${article.slug}`} className="after:absolute after:inset-0">
            {article.title}
          </Link>
        </h2>
        <p className="text-pretty font-sans text-base text-muted">{article.summary}</p>
      </div>
    </article>
  );
}

export function ArticleList({ articles }: { articles: ArticleCardData[] }) {
  if (articles.length === 0) {
    return <p className="font-sans text-muted">Nenhuma matéria publicada por aqui ainda.</p>;
  }

  const [featured, ...rest] = articles as [ArticleCardData, ...ArticleCardData[]];

  return (
    <div className="flex flex-col gap-16">
      <FeaturedArticle article={featured} />
      {rest.length > 0 && (
        <div className="grid gap-x-8 gap-y-12 border-t border-rule pt-12 sm:grid-cols-2 lg:grid-cols-3">
          {rest.map((article) => (
            <ArticleCard key={article.slug} article={article} />
          ))}
        </div>
      )}
    </div>
  );
}
