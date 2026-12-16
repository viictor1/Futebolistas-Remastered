import { beforeEach, describe, expect, it, vi } from "vitest";

import {
  createArticleAction,
  deleteArticleAction,
  previewMarkdownAction,
  publishArticleAction,
  unpublishArticleAction,
  updateArticleAction,
} from "@/app/admin/actions/articles";
import { getArticleForAdmin, listArticlesForAdmin } from "@/server/articles/service";
import { getDb } from "@/server/db/client";
import { articles } from "@/server/db/schema";
import { SESSION_COOKIE_NAME } from "@/server/auth/cookie-config";
import { createSession } from "@/server/auth/session";

import { createArticle, createUser } from "../support/factories";
import { cookieJar, resetNextRequest } from "../support/next-headers-mock";
import { expectRedirect } from "../support/next-mocks";

vi.mock("next/headers", () => import("../support/next-headers-mock"));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn(), refresh: vi.fn() }));

function form(data: Record<string, string>) {
  const fd = new FormData();
  for (const [k, v] of Object.entries(data)) fd.set(k, v);
  return fd;
}

let authorId: string;

beforeEach(async () => {
  resetNextRequest();
  const user = await createUser();
  authorId = user.id;
  const { token } = await createSession(user.id);
  cookieJar.set(SESSION_COOKIE_NAME, token);
});

describe("actions de matérias", () => {
  it("cria rascunho com a autora da sessão e abre a edição", async () => {
    const promise = createArticleAction(
      undefined,
      form({ title: "Nova matéria", slug: "", summary: "R", body: "C", coverUrl: "", publishedAt: "" }),
    );
    const error = await promise.catch((e: { digest?: string }) => e);
    const [article] = await listArticlesForAdmin({});
    expect(article).toMatchObject({ title: "Nova matéria", status: "rascunho" });
    expect(String((error as { digest?: string }).digest)).toContain(`/admin/materias/${article!.id}`);
    expect((await getArticleForAdmin(article!.id))?.authorId).toBe(authorId);
  });

  it("ignora campos que não estão no formulário (ex.: status, autora)", async () => {
    const fd = form({ title: "T", slug: "t", summary: "R", body: "C", coverUrl: "", publishedAt: "" });
    fd.set("status", "publicada");
    fd.set("authorId", "00000000-0000-4000-8000-000000000000");
    await createArticleAction(undefined, fd).catch(() => {});
    const [article] = await listArticlesForAdmin({});
    expect(article?.status).toBe("rascunho");
  });

  it("edita, publica, despublica e exclui com confirmação", async () => {
    const article = await createArticle({ authorId });
    const saved = await updateArticleAction(
      undefined,
      form({ id: article.id, title: "Editada", slug: article.slug, summary: "R", body: "C", coverUrl: "", publishedAt: "" }),
    );
    expect(saved).toEqual({ ok: true, message: "Matéria salva." });

    expect(await publishArticleAction(undefined, form({ id: article.id }))).toMatchObject({ ok: true });
    expect((await getArticleForAdmin(article.id))?.status).toBe("publicada");

    expect(await unpublishArticleAction(undefined, form({ id: article.id }))).toMatchObject({ ok: true });
    expect((await getArticleForAdmin(article.id))?.status).toBe("rascunho");

    expect(await deleteArticleAction(undefined, form({ id: article.id }))).toMatchObject({ ok: false, code: "INVALID" });
    await expectRedirect(deleteArticleAction(undefined, form({ id: article.id, confirmacao: "excluir" })), "/admin");
    expect(await getArticleForAdmin(article.id)).toBeNull();
  });

  it("grava e lê literalmente título/corpo com metacaracteres de SQL, sem afetar a tabela", async () => {
    const hostile = "'; DROP TABLE articles;-- $1";
    const promise = createArticleAction(
      undefined,
      form({ title: hostile, slug: "", summary: hostile, body: hostile, coverUrl: "", publishedAt: "" }),
    );
    await promise.catch(() => {});

    const [article] = await listArticlesForAdmin({});
    expect(article?.title).toBe(hostile);

    const full = await getArticleForAdmin(article!.id);
    expect(full?.summary).toBe(hostile);
    expect(full?.body).toBe(hostile);

    const rows = await getDb().select().from(articles);
    expect(rows).toHaveLength(1);
  });

  it("pré-visualiza o Markdown já sanitizado", async () => {
    const result = await previewMarkdownAction(undefined, form({ body: "**oi** <script>alert(1)</script>" }));
    expect(result).toMatchObject({ ok: true });
    if (result?.ok) {
      expect(result.html).toContain("<strong>oi</strong>");
      expect(result.html).not.toContain("<script");
    }
  });
});
