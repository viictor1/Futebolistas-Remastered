import Link from "next/link";

import { formatPublicDate } from "@/lib/dates";

export type ArticleCardData = {
  title: string;
  slug: string;
  summary: string;
  coverUrl: string | null;
  publishedAt: Date;
};

export function ArticleCard({ article }: { article: ArticleCardData }) {
  return (
    <article className="flex flex-col gap-3 sm:flex-row sm:gap-5">
      {article.coverUrl && (
        // eslint-disable-next-line @next/next/no-img-element -- next/image usa style inline, bloqueado pela CSP
        <img
          src={article.coverUrl}
          alt=""
          loading="lazy"
          className="aspect-[16/10] w-full rounded object-cover sm:w-56 sm:flex-none"
        />
      )}
      <div className="flex flex-col gap-2">
        <p className="text-xs font-medium uppercase tracking-wide text-neutral-500">
          <time dateTime={article.publishedAt.toISOString()}>{formatPublicDate(article.publishedAt)}</time>
        </p>
        <h2 className="font-serif text-xl font-bold leading-snug">
          <Link href={`/materias/${article.slug}`} className="hover:underline">
            {article.title}
          </Link>
        </h2>
        <p className="text-neutral-700">{article.summary}</p>
      </div>
    </article>
  );
}

export function ArticleList({ articles }: { articles: ArticleCardData[] }) {
  if (articles.length === 0) {
    return <p className="text-neutral-600">Nenhuma matéria publicada por aqui ainda.</p>;
  }
  return (
    <ul className="flex flex-col divide-y divide-neutral-200">
      {articles.map((article) => (
        <li key={article.slug} className="py-6 first:pt-0">
          <ArticleCard article={article} />
        </li>
      ))}
    </ul>
  );
}
