import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { cache } from "react";

import { ArticleList } from "@/components/public/article-card";
import { listPublishedBySection } from "@/server/articles/public";

const getSection = cache(listPublishedBySection);

export async function generateMetadata({ params }: PageProps<"/secoes/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const result = await getSection(slug);
  if (!result) return {};
  const { section } = result;
  return {
    title: section.name,
    description: section.description || `Matérias da seção ${section.name}.`,
    alternates: { canonical: `/secoes/${section.slug}` },
    openGraph: { type: "website", title: section.name, url: `/secoes/${section.slug}` },
  };
}

export default async function SectionPage({ params }: PageProps<"/secoes/[slug]">) {
  const { slug } = await params;
  const result = await getSection(slug);
  if (!result) notFound();

  return (
    <div className="flex flex-col gap-8">
      <header className="flex flex-col gap-2 border-b border-neutral-200 pb-6">
        <h1 className="font-serif text-3xl font-bold">{result.section.name}</h1>
        {result.section.description && <p className="text-neutral-700">{result.section.description}</p>}
      </header>
      <ArticleList articles={result.articles} showSection={false} />
    </div>
  );
}
