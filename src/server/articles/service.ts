import { desc, eq, sql } from "drizzle-orm";

import { getDb } from "@/server/db/client";
import { articles, sections, type Article, type ArticleStatus } from "@/server/db/schema";
import {
  fieldConflict,
  fieldFailure,
  invalid,
  notFound,
  ok,
  PG_FOREIGN_KEY_VIOLATION,
  PG_UNIQUE_VIOLATION,
  pgErrorCode,
  type ServiceFailure,
  type ServiceResult,
} from "@/server/result";
import { isUuid } from "@/server/validation";

import { articleInputSchema } from "./schema";

const NOT_FOUND = notFound("Matéria");

function translateDbError(error: unknown): ServiceFailure {
  const code = pgErrorCode(error);
  if (code === PG_UNIQUE_VIOLATION) return fieldConflict("slug", "Já existe uma matéria com esse slug.");
  if (code === PG_FOREIGN_KEY_VIOLATION) return fieldFailure("INVALID", "sectionId", "Seção não encontrada.");
  throw error;
}

export type AdminArticleListItem = {
  id: string;
  title: string;
  slug: string;
  status: ArticleStatus;
  publishedAt: Date | null;
  updatedAt: Date;
  sectionName: string;
};

/** Lista do painel. Mostra tudo, inclusive rascunhos: nunca use em páginas públicas. */
export async function listArticlesForAdmin(filter: { status?: ArticleStatus }): Promise<AdminArticleListItem[]> {
  return getDb()
    .select({
      id: articles.id,
      title: articles.title,
      slug: articles.slug,
      status: articles.status,
      publishedAt: articles.publishedAt,
      updatedAt: articles.updatedAt,
      sectionName: sections.name,
    })
    .from(articles)
    .innerJoin(sections, eq(sections.id, articles.sectionId))
    .where(filter.status ? eq(articles.status, filter.status) : undefined)
    .orderBy(desc(articles.updatedAt), desc(articles.createdAt));
}

export async function getArticleForAdmin(id: string): Promise<Article | null> {
  if (!isUuid(id)) return null;
  const [article] = await getDb().select().from(articles).where(eq(articles.id, id)).limit(1);
  return article ?? null;
}

export async function createArticle(raw: unknown, authorId: string): Promise<ServiceResult<Article>> {
  const parsed = articleInputSchema.safeParse(raw);
  if (!parsed.success) return invalid(parsed.error);
  try {
    const [article] = await getDb()
      .insert(articles)
      .values({ ...parsed.data, authorId, status: "rascunho" })
      .returning();
    return ok(article!);
  } catch (error) {
    return translateDbError(error);
  }
}

export async function updateArticle(id: string, raw: unknown): Promise<ServiceResult<Article>> {
  if (!isUuid(id)) return NOT_FOUND;
  const parsed = articleInputSchema.safeParse(raw);
  if (!parsed.success) return invalid(parsed.error);
  const { publishedAt, ...fields } = parsed.data;
  try {
    const [article] = await getDb()
      .update(articles)
      .set({
        ...fields,
        // Campo vazio numa matéria publicada mantém a data original (o banco exige uma data).
        publishedAt:
          publishedAt ??
          sql`case when ${articles.status} = 'publicada' then ${articles.publishedAt} else null end`,
        updatedAt: sql`now()`,
      })
      .where(eq(articles.id, id))
      .returning();
    return article ? ok(article) : NOT_FOUND;
  } catch (error) {
    return translateDbError(error);
  }
}

/** Publica agora, ou na data já definida (que pode estar no futuro: agendamento). */
export async function publishArticle(id: string, now = new Date()): Promise<ServiceResult<Article>> {
  if (!isUuid(id)) return NOT_FOUND;
  const [article] = await getDb()
    .update(articles)
    .set({
      status: "publicada",
      publishedAt: sql`coalesce(${articles.publishedAt}, ${now.toISOString()}::timestamptz)`,
      updatedAt: sql`now()`,
    })
    .where(eq(articles.id, id))
    .returning();
  return article ? ok(article) : NOT_FOUND;
}

export async function unpublishArticle(id: string): Promise<ServiceResult<Article>> {
  if (!isUuid(id)) return NOT_FOUND;
  const [article] = await getDb()
    .update(articles)
    .set({ status: "rascunho", updatedAt: sql`now()` })
    .where(eq(articles.id, id))
    .returning();
  return article ? ok(article) : NOT_FOUND;
}

export async function deleteArticle(id: string): Promise<ServiceResult<undefined>> {
  if (!isUuid(id)) return NOT_FOUND;
  const deleted = await getDb().delete(articles).where(eq(articles.id, id)).returning({ id: articles.id });
  return deleted.length > 0 ? ok(undefined) : NOT_FOUND;
}
