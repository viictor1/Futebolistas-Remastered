import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { cache } from "react";

import { ArticleView } from "@/components/public/article-view";
import { getPublishedArticleBySlug } from "@/server/articles/public";
import { renderMarkdown } from "@/server/markdown/render";

const getArticle = cache(getPublishedArticleBySlug);

export async function generateMetadata({ params }: PageProps<"/materias/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const article = await getArticle(slug);
  if (!article) return {};

  const url = `/materias/${article.slug}`;
  const images = article.coverUrl ? [{ url: article.coverUrl, alt: article.title }] : undefined;
  return {
    title: article.title,
    description: article.summary,
    authors: [{ name: article.authorName }],
    alternates: { canonical: url },
    openGraph: {
      type: "article",
      url,
      title: article.title,
      description: article.summary,
      siteName: "Futebolistas",
      locale: "pt_BR",
      publishedTime: article.publishedAt.toISOString(),
      modifiedTime: article.updatedAt.toISOString(),
      section: article.sectionName,
      authors: [article.authorName],
      images,
    },
    twitter: {
      card: images ? "summary_large_image" : "summary",
      title: article.title,
      description: article.summary,
      images: images?.map((image) => image.url),
    },
  };
}

export default async function ArticlePage({ params }: PageProps<"/materias/[slug]">) {
  const { slug } = await params;
  const article = await getArticle(slug);
  if (!article) notFound();

  return <ArticleView article={article} bodyHtml={await renderMarkdown(article.body)} />;
}
