import { getDb } from "@/server/db/client";
import { articles, sections, users, type ArticleStatus } from "@/server/db/schema";
import { hashPassword } from "@/server/auth/password";

export const ADMIN_EMAIL = "ana@futebolistas.com.br";
export const ADMIN_PASSWORD = "senha-forte-da-redatora";

export async function createUser(
  overrides: Partial<{ email: string; password: string; name: string }> = {},
) {
  const [user] = await getDb()
    .insert(users)
    .values({
      email: overrides.email ?? ADMIN_EMAIL,
      name: overrides.name ?? "Ana Julia",
      passwordHash: await hashPassword(overrides.password ?? ADMIN_PASSWORD),
    })
    .returning();
  return user!;
}

let counter = 0;

export async function createSection(overrides: Partial<{ name: string; slug: string }> = {}) {
  counter += 1;
  const [section] = await getDb()
    .insert(sections)
    .values({
      name: overrides.name ?? `Seção ${counter}`,
      slug: overrides.slug ?? `secao-${counter}`,
      description: "Descrição da seção",
    })
    .returning();
  return section!;
}

export async function createArticle(
  overrides: Partial<{
    title: string;
    slug: string;
    summary: string;
    body: string;
    status: ArticleStatus;
    publishedAt: Date | null;
    sectionId: string;
    authorId: string;
    coverUrl: string | null;
  }> = {},
) {
  counter += 1;
  const sectionId = overrides.sectionId ?? (await createSection()).id;
  const authorId =
    overrides.authorId ?? (await createUser({ email: `autora${counter}@exemplo.com` })).id;
  const status = overrides.status ?? "rascunho";
  const [article] = await getDb()
    .insert(articles)
    .values({
      title: overrides.title ?? `Matéria ${counter}`,
      slug: overrides.slug ?? `materia-${counter}`,
      summary: overrides.summary ?? "Resumo da matéria",
      body: overrides.body ?? "Corpo da matéria",
      coverUrl: overrides.coverUrl ?? null,
      status,
      publishedAt:
        overrides.publishedAt !== undefined
          ? overrides.publishedAt
          : status === "publicada"
            ? new Date(Date.now() - 60_000)
            : null,
      sectionId,
      authorId,
    })
    .returning();
  return article!;
}
