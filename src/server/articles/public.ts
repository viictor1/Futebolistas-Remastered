import { and, asc, desc, eq, isNotNull, lte, sql } from "drizzle-orm";

import { slugSchema } from "@/lib/slug";
import { getDb } from "@/server/db/client";
import { articles, sections, users } from "@/server/db/schema";

/**
 * A ÚNICA regra de visibilidade pública: status "publicada" e data de publicação já passada
 * (pelo relógio do banco). Toda consulta das páginas públicas, do sitemap e dos metadados passa
 * por aqui. Nunca use as funções de `service.ts` (painel) em páginas públicas.
 */
function publiclyVisible() {
  return and(
    eq(articles.status, "publicada"),
    isNotNull(articles.publishedAt),
    lte(articles.publishedAt, sql`now()`),
  );
}

const cardFields = {
  id: articles.id,
  title: articles.title,
  slug: articles.slug,
  summary: articles.summary,
  coverUrl: articles.coverUrl,
  publishedAt: sql<Date>`${articles.publishedAt}`.mapWith(articles.publishedAt),
  sectionName: sections.name,
  sectionSlug: sections.slug,
};

export type PublicArticleCard = {
  id: string;
  title: string;
  slug: string;
  summary: string;
  coverUrl: string | null;
  publishedAt: Date;
  sectionName: string;
  sectionSlug: string;
};

function publicArticles() {
  return getDb()
    .select(cardFields)
    .from(articles)
    .innerJoin(sections, eq(sections.id, articles.sectionId))
    .$dynamic();
}

const isValidSlug = (slug: string) => slugSchema.safeParse(slug).success;

export async function listLatestPublished(limit = 20): Promise<PublicArticleCard[]> {
  return publicArticles()
    .where(publiclyVisible())
    .orderBy(desc(articles.publishedAt))
    .limit(limit);
}

export async function listPublishedBySection(sectionSlug: string, limit = 50) {
  if (!isValidSlug(sectionSlug)) return null;
  const [section] = await getDb()
    .select({ id: sections.id, name: sections.name, slug: sections.slug, description: sections.description })
    .from(sections)
    .where(eq(sections.slug, sectionSlug))
    .limit(1);
  if (!section) return null;

  const items: PublicArticleCard[] = await publicArticles()
    .where(and(publiclyVisible(), eq(articles.sectionId, section.id)))
    .orderBy(desc(articles.publishedAt))
    .limit(limit);
  return { section, articles: items };
}

export type PublicArticle = PublicArticleCard & { body: string; updatedAt: Date; authorName: string };

export async function getPublishedArticleBySlug(slug: string): Promise<PublicArticle | null> {
  if (!isValidSlug(slug)) return null;
  const [article] = await getDb()
    .select({ ...cardFields, body: articles.body, updatedAt: articles.updatedAt, authorName: users.name })
    .from(articles)
    .innerJoin(sections, eq(sections.id, articles.sectionId))
    .innerJoin(users, eq(users.id, articles.authorId))
    .where(and(publiclyVisible(), eq(articles.slug, slug)))
    .limit(1);
  return article ?? null;
}

export async function listPublishedForSitemap(): Promise<{ slug: string; updatedAt: Date }[]> {
  return getDb()
    .select({ slug: articles.slug, updatedAt: articles.updatedAt })
    .from(articles)
    .where(publiclyVisible())
    .orderBy(desc(articles.publishedAt));
}

export async function listSectionsForNav(): Promise<{ name: string; slug: string }[]> {
  return getDb().select({ name: sections.name, slug: sections.slug }).from(sections).orderBy(asc(sections.name));
}
