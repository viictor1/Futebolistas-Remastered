import { eq, sql } from "drizzle-orm";
import { describe, expect, it } from "vitest";

import { getDb } from "@/server/db/client";
import { articles, sessions, users } from "@/server/db/schema";

async function makeUser(email = "ana@futebolistas.com.br") {
  const [user] = await getDb()
    .insert(users)
    .values({ email, name: "Ana Julia", passwordHash: "hash" })
    .returning();
  return user!;
}

/** Postgres devolve o erro original em `cause` quando passa pelo Drizzle. */
async function pgErrorCode(promise: Promise<unknown>): Promise<string | undefined> {
  try {
    await promise;
  } catch (error) {
    const cause = (error as { cause?: { code?: string } }).cause;
    return cause?.code ?? (error as { code?: string }).code;
  }
  return undefined;
}

describe("schema do banco", () => {
  it("cria as tabelas esperadas", async () => {
    const rows = await getDb().execute<{ table_name: string }>(
      sql`select table_name from information_schema.tables where table_schema = 'public' order by table_name`,
    );
    expect(rows.map((r) => r.table_name)).toEqual([
      "articles",
      "login_attempts",
      "sessions",
      "users",
    ]);
  });

  it("usuário nasce com papel admin e data de criação", async () => {
    const user = await makeUser();
    expect(user.role).toBe("admin");
    expect(user.createdAt).toBeInstanceOf(Date);
  });

  it("exige e-mail em minúsculas e único", async () => {
    expect(await pgErrorCode(makeUser("Ana@Futebolistas.com.br"))).toBe("23514");
    await makeUser();
    expect(await pgErrorCode(makeUser())).toBe("23505");
  });

  it("matéria nasce como rascunho e não pode ser publicada sem data", async () => {
    const user = await makeUser();
    const base = {
      title: "Título",
      summary: "Resumo",
      body: "Corpo",
      authorId: user.id,
    };

    const [draft] = await getDb()
      .insert(articles)
      .values({ ...base, slug: "rascunho" })
      .returning();
    expect(draft!.status).toBe("rascunho");
    expect(draft!.publishedAt).toBeNull();

    expect(
      await pgErrorCode(
        getDb().insert(articles).values({ ...base, slug: "sem-data", status: "publicada" }),
      ),
    ).toBe("23514");
    expect(
      await pgErrorCode(getDb().insert(articles).values({ ...base, slug: "rascunho" })),
    ).toBe("23505");
  });

  it("apaga as sessões junto com o usuário", async () => {
    const user = await makeUser();
    await getDb()
      .insert(sessions)
      .values({ id: "a".repeat(64), userId: user.id, expiresAt: new Date(Date.now() + 1000) });
    await getDb().delete(users).where(eq(users.id, user.id));
    expect(await getDb().select().from(sessions)).toHaveLength(0);
  });

  it("só aceita hash SHA-256 em hexadecimal como id de sessão", async () => {
    const user = await makeUser();
    expect(
      await pgErrorCode(
        getDb()
          .insert(sessions)
          .values({ id: "token-puro", userId: user.id, expiresAt: new Date() }),
      ),
    ).toBe("23514");
  });
});
