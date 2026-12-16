import { readdirSync } from "node:fs";
import path from "node:path";

import { sql } from "drizzle-orm";
import { beforeEach, describe, expect, it, vi } from "vitest";

import * as articleActions from "@/app/admin/actions/articles";
import * as sectionActions from "@/app/admin/actions/sections";
import { SESSION_COOKIE_NAME } from "@/server/auth/cookie-config";
import { login } from "@/server/auth/login";
import { createSession, invalidateSession, SESSION_TTL_MS } from "@/server/auth/session";
import { UNAUTHORIZED } from "@/server/actions/action-state";
import { getDb } from "@/server/db/client";

import { ADMIN_EMAIL, ADMIN_PASSWORD, createArticle, createUser } from "../support/factories";
import { cookieJar, resetNextRequest } from "../support/next-headers-mock";

vi.mock("next/headers", () => import("../support/next-headers-mock"));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn(), refresh: vi.fn() }));

/** Todos os módulos de Server Actions do painel. O login/logout (auth.ts) fica de fora. */
const PANEL_ACTION_MODULES: Record<string, Record<string, unknown>> = {
  "articles.ts": articleActions,
  "sections.ts": sectionActions,
};

type Action = (state: unknown, formData: FormData) => Promise<unknown>;

const actions = Object.entries(PANEL_ACTION_MODULES).flatMap(([file, mod]) =>
  Object.entries(mod)
    .filter(([, value]) => typeof value === "function")
    .map(([name, fn]) => ({ label: `${file} › ${name}`, file, fn: fn as Action })),
);

/**
 * Formulário "válido" com todos os campos que as actions usam, para que só a sessão impeça a
 * ação. O `id` aponta para uma seção ou para uma matéria, conforme o módulo.
 */
async function fullForm(file: string) {
  const article = await createArticle({ status: "rascunho" });
  const fd = new FormData();
  const fields: Record<string, string> = {
    id: file === "sections.ts" ? article.sectionId : article.id,
    name: "Seção invasora",
    title: "Matéria invasora",
    slug: "invasora",
    description: "x",
    summary: "x",
    body: "x",
    sectionId: article.sectionId,
    coverUrl: "",
    publishedAt: "",
    confirmacao: "excluir",
  };
  for (const [k, v] of Object.entries(fields)) fd.set(k, v);
  return fd;
}

async function snapshot() {
  const rows = await getDb().execute<{ dump: string }>(sql`
    select coalesce((select json_agg(s order by s.id)::text from sections s), '') ||
           coalesce((select json_agg(a order by a.id)::text from articles a), '') as dump`);
  return rows[0]!.dump;
}

const states = {
  "sem sessão": async () => {},
  "com sessão expirada": async () => {
    const user = await createUser({ email: "expirada@exemplo.com" });
    const { token } = await createSession(user.id, new Date(Date.now() - SESSION_TTL_MS - 60_000));
    cookieJar.set(SESSION_COOKIE_NAME, token);
  },
  "com sessão de logout": async () => {
    await createUser();
    const result = await login({ email: ADMIN_EMAIL, password: ADMIN_PASSWORD, ip: "203.0.113.70" });
    if (!result.ok) throw new Error("login de teste falhou");
    await invalidateSession(result.token);
    cookieJar.set(SESSION_COOKIE_NAME, result.token);
  },
  "com token inventado": async () => {
    cookieJar.set(SESSION_COOKIE_NAME, "A".repeat(43));
  },
};

beforeEach(() => {
  resetNextRequest();
});

describe("autorização das Server Actions do painel", () => {
  it("cobre todos os módulos de actions do painel", () => {
    const dir = path.join(process.cwd(), "src/app/admin/actions");
    const files = readdirSync(dir).filter((f) => f.endsWith(".ts") && f !== "auth.ts" && !f.endsWith(".test.ts"));
    expect(files.sort()).toEqual(Object.keys(PANEL_ACTION_MODULES).sort());
    expect(actions.length).toBeGreaterThan(0);
  });

  it("todo Route Handler do painel tem teste de autorização", () => {
    // Novos handlers em src/app/api/admin precisam de um teste como o de tests/integration/uploads.test.ts
    // (sem sessão, sessão expirada, sessão de logout e Origin) antes de entrar nesta lista.
    const dir = path.join(process.cwd(), "src/app/api/admin");
    const handlers = readdirSync(dir, { recursive: true, encoding: "utf8" }).filter((f) => f.endsWith("route.ts"));
    expect(handlers.sort()).toEqual([path.join("uploads", "route.ts")]);
  });

  for (const [stateName, arrange] of Object.entries(states)) {
    describe(stateName, () => {
      for (const { label, file, fn } of actions) {
        it(`${label} devolve não autorizado e não muda nada`, async () => {
          const form = await fullForm(file);
          await arrange();
          const before = await snapshot();
          await expect(fn(undefined, form)).resolves.toEqual(UNAUTHORIZED);
          expect(await snapshot()).toBe(before);
        });
      }
    });
  }

  it("controle: com sessão válida as mesmas actions passam da checagem", async () => {
    await createUser();
    const result = await login({ email: ADMIN_EMAIL, password: ADMIN_PASSWORD, ip: "203.0.113.71" });
    if (!result.ok) throw new Error("login de teste falhou");
    for (const { label, file, fn } of actions) {
      cookieJar.set(SESSION_COOKIE_NAME, result.token);
      const form = await fullForm(file);
      const outcome = await fn(undefined, form).catch((e: unknown) => e);
      expect(outcome, label).not.toEqual(UNAUTHORIZED);
    }
  });
});
