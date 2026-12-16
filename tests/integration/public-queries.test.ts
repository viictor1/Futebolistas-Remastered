import { eq } from "drizzle-orm";
import { describe, expect, it } from "vitest";

import {
  getPublishedArticleBySlug,
  listLatestPublished,
  listPublishedBySection,
  listPublishedForSitemap,
  listSectionsForNav,
} from "@/server/articles/public";
import { getDb } from "@/server/db/client";
import { articles } from "@/server/db/schema";

import { createArticle, createSection, createUser } from "../support/factories";

const HOUR = 3_600_000;

async function scenario() {
  const author = await createUser();
  const section = await createSection({ name: "Política", slug: "politica" });
  const base = { sectionId: section.id, authorId: author.id };
  const published = await createArticle({
    ...base,
    title: "Publicada",
    slug: "publicada",
    status: "publicada",
    publishedAt: new Date(Date.now() - HOUR),
  });
  const draft = await createArticle({ ...base, title: "Rascunho", slug: "rascunho" });
  const scheduled = await createArticle({
    ...base,
    title: "Agendada",
    slug: "agendada",
    status: "publicada",
    publishedAt: new Date(Date.now() + HOUR),
  });
  const unpublished = await createArticle({
    ...base,
    title: "Despublicada",
    slug: "despublicada",
    status: "rascunho",
    publishedAt: new Date(Date.now() - 2 * HOUR),
  });
  return { section, published, draft, scheduled, unpublished };
}

describe("consultas públicas", () => {
  it("a home só mostra matérias publicadas com data já passada", async () => {
    await scenario();
    expect((await listLatestPublished()).map((a) => a.slug)).toEqual(["publicada"]);
  });

  it("a página da seção só mostra matérias publicadas", async () => {
    await scenario();
    const result = await listPublishedBySection("politica");
    expect(result?.section.name).toBe("Política");
    expect(result?.articles.map((a) => a.slug)).toEqual(["publicada"]);
  });

  it("rascunho, agendada e despublicada não abrem pelo slug direto", async () => {
    await scenario();
    expect(await getPublishedArticleBySlug("publicada")).toMatchObject({ title: "Publicada", sectionSlug: "politica", authorName: "Ana Julia" });
    expect(await getPublishedArticleBySlug("rascunho")).toBeNull();
    expect(await getPublishedArticleBySlug("agendada")).toBeNull();
    expect(await getPublishedArticleBySlug("despublicada")).toBeNull();
  });

  it("o sitemap só lista matérias publicadas", async () => {
    await scenario();
    expect((await listPublishedForSitemap()).map((a) => a.slug)).toEqual(["publicada"]);
  });

  it("a matéria agendada aparece quando chega a hora", async () => {
    const { scheduled } = await scenario();
    expect(await getPublishedArticleBySlug("agendada")).toBeNull();
    await getDb()
      .update(articles)
      .set({ publishedAt: new Date(Date.now() - 1000) })
      .where(eq(articles.id, scheduled.id));
    expect(await getPublishedArticleBySlug("agendada")).not.toBeNull();
    expect((await listLatestPublished()).map((a) => a.slug)).toContain("agendada");
  });

  it("ordena da mais recente para a mais antiga e respeita o limite", async () => {
    const author = await createUser({ email: "outra@exemplo.com" });
    const section = await createSection();
    for (let i = 1; i <= 3; i++) {
      await createArticle({
        authorId: author.id,
        sectionId: section.id,
        slug: `m${i}`,
        status: "publicada",
        publishedAt: new Date(Date.now() - i * HOUR),
      });
    }
    expect((await listLatestPublished(2)).map((a) => a.slug)).toEqual(["m1", "m2"]);
  });

  it("slug inválido ou seção inexistente devolvem null", async () => {
    await scenario();
    expect(await getPublishedArticleBySlug("../admin")).toBeNull();
    expect(await getPublishedArticleBySlug("A".repeat(500))).toBeNull();
    expect(await listPublishedBySection("nao-existe")).toBeNull();
    expect(await listPublishedBySection("Inválida!")).toBeNull();
  });

  it("não expõe o corpo nas listagens", async () => {
    await scenario();
    const [item] = await listLatestPublished();
    expect(item).not.toHaveProperty("body");
    expect(item).not.toHaveProperty("authorId");
  });

  it("lista as seções para a navegação em ordem alfabética", async () => {
    await createSection({ name: "Seleção", slug: "selecao" });
    await createSection({ name: "Clubes", slug: "clubes" });
    expect((await listSectionsForNav()).map((s) => s.slug)).toEqual(["clubes", "selecao"]);
  });
});
