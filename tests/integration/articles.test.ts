import { describe, expect, it } from "vitest";

import {
  createArticle,
  deleteArticle,
  getArticleForAdmin,
  listArticlesForAdmin,
  publishArticle,
  unpublishArticle,
  updateArticle,
} from "@/server/articles/service";

import { createArticle as makeArticle, createSection, createUser } from "../support/factories";

const MISSING = "00000000-0000-4000-8000-000000000000";

async function setup() {
  const author = await createUser();
  const section = await createSection({ name: "Política", slug: "politica" });
  const input = {
    title: "  CBF anuncia nova liga feminina  ",
    slug: "",
    summary: "Resumo da matéria",
    body: "Corpo em **Markdown**",
    sectionId: section.id,
    coverUrl: "",
    publishedAt: "",
  };
  return { author, section, input };
}

describe("serviço de matérias (painel)", () => {
  it("cria como rascunho, com slug do título e a autora da sessão", async () => {
    const { author, input } = await setup();
    const result = await createArticle(input, author.id);
    expect(result).toMatchObject({
      ok: true,
      data: { title: "CBF anuncia nova liga feminina", slug: "cbf-anuncia-nova-liga-feminina", status: "rascunho", authorId: author.id, publishedAt: null, coverUrl: null },
    });
  });

  it("aceita data de publicação no horário de Brasília", async () => {
    const { author, input } = await setup();
    const result = await createArticle({ ...input, publishedAt: "2027-01-10T09:00" }, author.id);
    expect(result.ok && result.data.publishedAt?.toISOString()).toBe("2027-01-10T12:00:00.000Z");
  });

  it("valida os campos", async () => {
    const { author, input } = await setup();
    const result = await createArticle(
      { ...input, title: "", summary: "", body: "", sectionId: "x", slug: "Ruim", publishedAt: "amanhã" },
      author.id,
    );
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(Object.keys(result.fieldErrors ?? {}).sort()).toEqual(["body", "publishedAt", "sectionId", "slug", "summary", "title"]);
  });

  it("aceita como capa só arquivos do nosso upload", async () => {
    const { author, input } = await setup();
    const ours = "/uploads/0123456789abcdef0123456789abcdef.webp";
    const result = await createArticle({ ...input, coverUrl: ours }, author.id);
    expect(result).toMatchObject({ ok: true, data: { coverUrl: ours } });

    for (const coverUrl of ["https://rastreador.example/pixel.gif", "javascript:alert(1)", "/uploads/../x.jpg"]) {
      const bad = await createArticle({ ...input, slug: `capa-${Math.random().toString(36).slice(2, 8)}`, coverUrl }, author.id);
      expect(bad, coverUrl).toMatchObject({ ok: false, fieldErrors: { coverUrl: ["Capa inválida. Envie a imagem pelo campo de capa."] } });
    }
  });

  it("limita o tamanho do corpo", async () => {
    const { author, input } = await setup();
    const result = await createArticle({ ...input, body: "a".repeat(100_001) }, author.id);
    expect(result).toMatchObject({ ok: false, fieldErrors: { body: expect.any(Array) } });
  });

  it("recusa seção inexistente e slug repetido como erros de campo", async () => {
    const { author, input } = await setup();
    expect(await createArticle({ ...input, sectionId: MISSING }, author.id)).toMatchObject({
      ok: false,
      fieldErrors: { sectionId: ["Seção não encontrada."] },
    });
    await createArticle(input, author.id);
    expect(await createArticle(input, author.id)).toMatchObject({
      ok: false,
      code: "CONFLICT",
      fieldErrors: { slug: ["Já existe uma matéria com esse slug."] },
    });
  });

  it("edita e mantém a data de publicação de matéria publicada quando o campo vem vazio", async () => {
    const article = await makeArticle({ status: "publicada", publishedAt: new Date("2026-01-01T12:00:00Z") });
    const result = await updateArticle(article.id, {
      title: "Novo título",
      slug: "novo-titulo",
      summary: "Novo resumo",
      body: "Novo corpo",
      sectionId: article.sectionId,
      coverUrl: "",
      publishedAt: "",
    });
    expect(result).toMatchObject({ ok: true, data: { title: "Novo título", status: "publicada" } });
    if (!result.ok) return;
    expect(result.data.publishedAt?.toISOString()).toBe("2026-01-01T12:00:00.000Z");
    expect(result.data.updatedAt.getTime()).toBeGreaterThan(article.updatedAt.getTime());
  });

  it("publica com a data de agora quando não há data, e respeita agendamento", async () => {
    const draft = await makeArticle();
    const now = new Date("2026-12-16T15:00:00Z");
    const published = await publishArticle(draft.id, now);
    expect(published).toMatchObject({ ok: true, data: { status: "publicada", publishedAt: now } });

    const future = new Date(Date.now() + 86_400_000);
    const scheduled = await makeArticle({ publishedAt: future });
    const result = await publishArticle(scheduled.id);
    expect(result).toMatchObject({ ok: true, data: { status: "publicada", publishedAt: future } });
  });

  it("despublica voltando para rascunho", async () => {
    const article = await makeArticle({ status: "publicada" });
    expect(await unpublishArticle(article.id)).toMatchObject({ ok: true, data: { status: "rascunho" } });
  });

  it("exclui", async () => {
    const article = await makeArticle();
    expect(await deleteArticle(article.id)).toEqual({ ok: true, data: undefined });
    expect(await getArticleForAdmin(article.id)).toBeNull();
  });

  it("devolve NOT_FOUND para ids inexistentes ou inválidos", async () => {
    for (const id of [MISSING, "nao-e-uuid"]) {
      expect(await publishArticle(id)).toMatchObject({ ok: false, code: "NOT_FOUND" });
      expect(await unpublishArticle(id)).toMatchObject({ ok: false, code: "NOT_FOUND" });
      expect(await deleteArticle(id)).toMatchObject({ ok: false, code: "NOT_FOUND" });
      expect(await getArticleForAdmin(id)).toBeNull();
    }
  });

  it("lista para o painel com filtro de status, nome da seção e mais recentes primeiro", async () => {
    const section = await createSection({ name: "Clubes", slug: "clubes" });
    const draft = await makeArticle({ title: "Rascunho", sectionId: section.id });
    const published = await makeArticle({ title: "Publicada", status: "publicada", sectionId: section.id });

    const all = await listArticlesForAdmin({});
    expect(all.map((a) => a.title)).toEqual(["Publicada", "Rascunho"]);
    expect(all[0]).toMatchObject({ sectionName: "Clubes", status: "publicada" });
    expect(all[0]).not.toHaveProperty("body");

    expect((await listArticlesForAdmin({ status: "rascunho" })).map((a) => a.id)).toEqual([draft.id]);
    expect((await listArticlesForAdmin({ status: "publicada" })).map((a) => a.id)).toEqual([published.id]);
  });
});
