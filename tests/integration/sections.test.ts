import { describe, expect, it } from "vitest";

import {
  createSection,
  deleteSection,
  getSectionById,
  listSections,
  updateSection,
} from "@/server/sections/service";

import { createArticle, createSection as makeSection } from "../support/factories";

describe("serviço de seções", () => {
  it("cria seção e deriva o slug do nome quando ele vem vazio", async () => {
    const result = await createSection({ name: "Política e Gestão", slug: "", description: "  Bastidores  " });
    expect(result).toMatchObject({ ok: true, data: { name: "Política e Gestão", slug: "politica-e-gestao", description: "Bastidores" } });
  });

  it("valida nome, slug e descrição", async () => {
    const result = await createSection({ name: "", slug: "Slug Ruim", description: "x".repeat(501) });
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.code).toBe("INVALID");
    expect(Object.keys(result.fieldErrors ?? {}).sort()).toEqual(["description", "name", "slug"]);
  });

  it("recusa entrada que não é texto", async () => {
    const result = await createSection({ name: new Blob(["x"]), slug: 1, description: null });
    expect(result).toMatchObject({ ok: false, code: "INVALID" });
  });

  it("recusa slug repetido com mensagem amigável", async () => {
    await createSection({ name: "Política", slug: "politica", description: "" });
    const result = await createSection({ name: "Outra", slug: "politica", description: "" });
    expect(result).toMatchObject({ ok: false, code: "CONFLICT", fieldErrors: { slug: ["Já existe uma seção com esse slug."] } });
  });

  it("lista em ordem alfabética", async () => {
    await createSection({ name: "Seleção", slug: "", description: "" });
    await createSection({ name: "Clubes", slug: "", description: "" });
    expect((await listSections()).map((s) => s.name)).toEqual(["Clubes", "Seleção"]);
  });

  it("edita e atualiza a data de atualização", async () => {
    const section = await makeSection({ name: "Antiga", slug: "antiga" });
    const result = await updateSection(section.id, { name: "Nova", slug: "nova", description: "D" });
    expect(result).toMatchObject({ ok: true, data: { name: "Nova", slug: "nova", description: "D" } });
    if (result.ok) expect(result.data.updatedAt.getTime()).toBeGreaterThanOrEqual(section.updatedAt.getTime());
  });

  it("devolve NOT_FOUND para id inexistente ou inválido", async () => {
    const valid = { name: "X", slug: "x", description: "" };
    expect(await updateSection("00000000-0000-4000-8000-000000000000", valid)).toMatchObject({ ok: false, code: "NOT_FOUND" });
    expect(await updateSection("nao-e-uuid", valid)).toMatchObject({ ok: false, code: "NOT_FOUND" });
    expect(await getSectionById("nao-e-uuid")).toBeNull();
    expect(await deleteSection("nao-e-uuid")).toMatchObject({ ok: false, code: "NOT_FOUND" });
  });

  it("exclui seção vazia, mas não seção com matérias", async () => {
    const empty = await makeSection();
    expect(await deleteSection(empty.id)).toEqual({ ok: true, data: undefined });
    expect(await getSectionById(empty.id)).toBeNull();

    const article = await createArticle();
    const result = await deleteSection(article.sectionId);
    expect(result).toMatchObject({ ok: false, code: "CONFLICT" });
    if (!result.ok) expect(result.error).toMatch(/matérias/);
  });
});
