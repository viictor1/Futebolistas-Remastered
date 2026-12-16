import type { MetadataRoute } from "next";

import { listPublishedForSitemap } from "@/server/articles/public";
import { getEnv } from "@/server/env";

// Gerado a cada requisição: matérias agendadas entram assim que chega a hora.
export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = getEnv().APP_URL;
  const articles = await listPublishedForSitemap();
  return [
    { url: base, changeFrequency: "hourly", priority: 1 },
    { url: `${base}/historia`, changeFrequency: "yearly" },
    ...articles.map((article) => ({ url: `${base}/materias/${article.slug}`, lastModified: article.updatedAt })),
  ];
}
