import { beforeEach, describe, expect, it, vi } from "vitest";

import {
  createSectionAction,
  deleteSectionAction,
  updateSectionAction,
} from "@/app/admin/actions/sections";
import { SESSION_COOKIE_NAME } from "@/server/auth/cookie-config";
import { createSession } from "@/server/auth/session";
import { getSectionById, listSections } from "@/server/sections/service";

import { createArticle, createSection, createUser } from "../support/factories";
import { cookieJar, resetNextRequest } from "../support/next-headers-mock";
import { expectRedirect } from "../support/next-mocks";

vi.mock("next/headers", () => import("../support/next-headers-mock"));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn(), refresh: vi.fn() }));

function form(data: Record<string, string>) {
  const fd = new FormData();
  for (const [k, v] of Object.entries(data)) fd.set(k, v);
  return fd;
}

beforeEach(async () => {
  resetNextRequest();
  const user = await createUser();
  const { token } = await createSession(user.id);
  cookieJar.set(SESSION_COOKIE_NAME, token);
});

describe("actions de seções", () => {
  it("cria e volta para a lista", async () => {
    await expectRedirect(
      createSectionAction(undefined, form({ name: "Bastidores", slug: "", description: "Política" })),
      "/admin/secoes",
    );
    expect((await listSections()).map((s) => s.slug)).toEqual(["bastidores"]);
  });

  it("devolve erros de campo", async () => {
    const result = await createSectionAction(undefined, form({ name: "", slug: "X Y", description: "" }));
    expect(result).toMatchObject({ ok: false, code: "INVALID", fieldErrors: { name: expect.any(Array), slug: expect.any(Array) } });
  });

  it("edita", async () => {
    const section = await createSection({ name: "A", slug: "a" });
    const result = await updateSectionAction(undefined, form({ id: section.id, name: "B", slug: "b", description: "" }));
    expect(result).toEqual({ ok: true, message: "Seção salva." });
    expect((await getSectionById(section.id))?.slug).toBe("b");
  });

  it("exige confirmação explícita para excluir", async () => {
    const section = await createSection();
    const result = await deleteSectionAction(undefined, form({ id: section.id }));
    expect(result).toMatchObject({ ok: false, code: "INVALID" });
    expect(await getSectionById(section.id)).not.toBeNull();

    await expectRedirect(deleteSectionAction(undefined, form({ id: section.id, confirmacao: "excluir" })), "/admin/secoes");
    expect(await getSectionById(section.id)).toBeNull();
  });

  it("explica por que não exclui seção com matérias", async () => {
    const article = await createArticle();
    const result = await deleteSectionAction(undefined, form({ id: article.sectionId, confirmacao: "excluir" }));
    expect(result).toMatchObject({ ok: false, code: "CONFLICT" });
  });
});
