import { eq } from "drizzle-orm";
import { describe, expect, it } from "vitest";

import {
  createSession,
  invalidateSession,
  invalidateUserSessions,
  SESSION_TTL_MS,
  validateSessionToken,
} from "@/server/auth/session";
import { hashSessionToken } from "@/server/auth/token";
import { getDb } from "@/server/db/client";
import { sessions } from "@/server/db/schema";

import { createUser } from "../support/factories";

const HOUR = 3_600_000;

describe("sessões", () => {
  it("cria sessão de 7 dias guardando só o hash do token", async () => {
    const user = await createUser();
    const now = new Date();
    const { token, expiresAt } = await createSession(user.id, now);

    expect(SESSION_TTL_MS).toBe(7 * 24 * HOUR);
    expect(expiresAt.getTime()).toBe(now.getTime() + SESSION_TTL_MS);
    const rows = await getDb().select().from(sessions);
    expect(rows).toHaveLength(1);
    expect(rows[0]!.id).toBe(hashSessionToken(token));
    expect(rows[0]!.id).not.toBe(token);
  });

  it("valida o token e devolve o usuário", async () => {
    const user = await createUser();
    const { token } = await createSession(user.id);
    const result = await validateSessionToken(token);
    expect(result?.user).toMatchObject({ id: user.id, email: user.email, role: "admin" });
    expect(result?.user).not.toHaveProperty("passwordHash");
  });

  it("recusa token desconhecido ou malformado", async () => {
    expect(await validateSessionToken("x".repeat(43))).toBeNull();
    expect(await validateSessionToken("")).toBeNull();
    expect(await validateSessionToken("' or 1=1 --")).toBeNull();
  });

  it("recusa e apaga sessão expirada", async () => {
    const user = await createUser();
    const createdAt = new Date(Date.now() - SESSION_TTL_MS - HOUR);
    const { token } = await createSession(user.id, createdAt);
    expect(await validateSessionToken(token)).toBeNull();
    expect(await getDb().select().from(sessions)).toHaveLength(0);
  });

  it("renova a expiração com o uso", async () => {
    const user = await createUser();
    const createdAt = new Date(Date.now() - 2 * 24 * HOUR);
    const { token } = await createSession(user.id, createdAt);
    const now = new Date();
    const result = await validateSessionToken(token, now);
    expect(result?.session.expiresAt.getTime()).toBe(now.getTime() + SESSION_TTL_MS);
    const [row] = await getDb()
      .select()
      .from(sessions)
      .where(eq(sessions.id, hashSessionToken(token)));
    expect(row!.expiresAt.getTime()).toBe(now.getTime() + SESSION_TTL_MS);
  });

  it("invalida uma sessão (logout)", async () => {
    const user = await createUser();
    const { token } = await createSession(user.id);
    await invalidateSession(token);
    expect(await validateSessionToken(token)).toBeNull();
  });

  it("invalida todas as sessões de um usuário", async () => {
    const user = await createUser();
    const a = await createSession(user.id);
    const b = await createSession(user.id);
    await invalidateUserSessions(user.id);
    expect(await validateSessionToken(a.token)).toBeNull();
    expect(await validateSessionToken(b.token)).toBeNull();
  });
});
