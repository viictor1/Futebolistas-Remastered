import Link from "next/link";

import { formatPublicDate } from "@/lib/dates";

import { ArticleCarousel } from "./article-carousel";

export type ArticleCardData = {
  title: string;
  slug: string;
  summary: string;
  coverUrl: string | null;
  publishedAt: Date;
};

export function ArticleCard({ article }: { article: ArticleCardData }) {
  return (
    <article
      data-slide
      className="flex w-[85%] flex-none snap-start flex-col bg-white shadow-[0_5px_10px_rgba(0,0,0,0.1)] transition-transform sm:w-64 sm:hover:scale-105"
    >
      <div className="h-2 w-full bg-neutral-200" />
      <div className="flex flex-col items-center gap-3 p-4 sm:p-5">
        {article.coverUrl && (
          // eslint-disable-next-line @next/next/no-img-element -- next/image usa style inline, bloqueado pela CSP
          <img
            src={article.coverUrl}
            alt=""
            loading="lazy"
            className="aspect-[4/3] w-full object-cover sm:aspect-auto sm:h-40 sm:object-contain"
          />
        )}
        <p className="text-xs uppercase tracking-wide text-site-text">
          <time dateTime={article.publishedAt.toISOString()}>{formatPublicDate(article.publishedAt)}</time>
        </p>
        <h2 className="text-center font-semibold leading-snug">{article.title}</h2>
        <Link href={`/materias/${article.slug}`} className="text-sm text-blue-700 underline">
          Ler Mais
        </Link>
      </div>
    </article>
  );
}

export function ArticleList({ articles }: { articles: ArticleCardData[] }) {
  if (articles.length === 0) {
    return <p className="text-site-text">Nenhuma matéria publicada por aqui ainda.</p>;
  }
  return (
    <ArticleCarousel>
      {articles.map((article) => (
        <ArticleCard key={article.slug} article={article} />
      ))}
    </ArticleCarousel>
  );
}
