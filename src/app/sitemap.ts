import type { MetadataRoute } from "next";

import { listPublishedForSitemap, listSectionsForNav } from "@/server/articles/public";
import { getEnv } from "@/server/env";

// Gerado a cada requisição: matérias agendadas entram assim que chega a hora.
export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = getEnv().APP_URL;
  const [articles, sections] = await Promise.all([listPublishedForSitemap(), listSectionsForNav()]);
  return [
    { url: base, changeFrequency: "hourly", priority: 1 },
    ...sections.map((section) => ({ url: `${base}/secoes/${section.slug}`, changeFrequency: "daily" as const })),
    ...articles.map((article) => ({ url: `${base}/materias/${article.slug}`, lastModified: article.updatedAt })),
  ];
}
