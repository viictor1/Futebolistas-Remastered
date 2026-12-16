import { sql } from "drizzle-orm";
import { describe, expect, it } from "vitest";

import { INVALID_CREDENTIALS, login } from "@/server/auth/login";
import { validateSessionToken } from "@/server/auth/session";
import { getDb } from "@/server/db/client";
import { loginAttempts } from "@/server/db/schema";

import { ADMIN_EMAIL, ADMIN_PASSWORD, createUser } from "../support/factories";

const MIN = 60_000;
const IP = "203.0.113.10";

describe("login", () => {
  it("entra com e-mail e senha corretos e cria sessão válida", async () => {
    await createUser();
    const result = await login({ email: ADMIN_EMAIL, password: ADMIN_PASSWORD, ip: IP });
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(await validateSessionToken(result.token)).not.toBeNull();
  });

  it("normaliza o e-mail", async () => {
    await createUser();
    const result = await login({ email: "  ANA@Futebolistas.com.br ", password: ADMIN_PASSWORD, ip: IP });
    expect(result.ok).toBe(true);
  });

  it("dá a mesma resposta para e-mail inexistente e senha errada", async () => {
    await createUser();
    const wrongPassword = await login({ email: ADMIN_EMAIL, password: "senha-errada-123", ip: IP });
    const unknownEmail = await login({ email: "nao@existe.com", password: ADMIN_PASSWORD, ip: "203.0.113.11" });
    expect(wrongPassword).toEqual({ ok: false, reason: INVALID_CREDENTIALS });
    expect(unknownEmail).toEqual(wrongPassword);
  });

  it("leva tempo parecido para e-mail inexistente e senha errada", async () => {
    await createUser();
    const time = async (email: string, ip: string) => {
      const start = performance.now();
      await login({ email, password: "senha-errada-123", ip });
      return performance.now() - start;
    };
    const wrong: number[] = [];
    const unknown: number[] = [];
    for (let i = 0; i < 3; i++) {
      wrong.push(await time(ADMIN_EMAIL, `198.51.100.${i}`));
      unknown.push(await time(`ninguem${i}@exemplo.com`, `198.51.100.${10 + i}`));
    }
    const median = (xs: number[]) => xs.sort((a, b) => a - b)[1]!;
    const ratio = median(unknown) / median(wrong);
    expect(ratio).toBeGreaterThan(0.5);
    expect(ratio).toBeLessThan(2);
  });

  it("bloqueia o e-mail depois de 5 falhas, mesmo com a senha certa, e libera depois do prazo", async () => {
    await createUser();
    const start = new Date();
    for (let i = 0; i < 5; i++) {
      const r = await login(
        { email: ADMIN_EMAIL, password: "senha-errada-123", ip: `198.51.100.${i}` },
        new Date(start.getTime() + i * MIN),
      );
      expect(r).toEqual({ ok: false, reason: INVALID_CREDENTIALS });
    }

    const fifth = start.getTime() + 4 * MIN;
    const blocked = await login(
      { email: ADMIN_EMAIL, password: ADMIN_PASSWORD, ip: "198.51.100.99" },
      new Date(fifth + 14 * MIN),
    );
    expect(blocked).toMatchObject({ ok: false, reason: "rate_limited" });
    if (!blocked.ok && blocked.reason === "rate_limited") {
      expect(blocked.retryAfterSeconds).toBe(60);
    }

    const released = await login(
      { email: ADMIN_EMAIL, password: ADMIN_PASSWORD, ip: "198.51.100.99" },
      new Date(fifth + 15 * MIN + 1000),
    );
    expect(released.ok).toBe(true);
  });

  it("bloqueia o IP depois de 5 falhas com e-mails diferentes", async () => {
    await createUser();
    for (let i = 0; i < 5; i++) {
      await login({ email: `tentativa${i}@exemplo.com`, password: "senha-errada-123", ip: IP });
    }
    const blocked = await login({ email: ADMIN_EMAIL, password: ADMIN_PASSWORD, ip: IP });
    expect(blocked).toMatchObject({ ok: false, reason: "rate_limited" });

    const otherIp = await login({ email: ADMIN_EMAIL, password: ADMIN_PASSWORD, ip: "203.0.113.200" });
    expect(otherIp.ok).toBe(true);
  });

  it("não registra a senha nas tentativas", async () => {
    await createUser();
    await login({ email: ADMIN_EMAIL, password: "senha-errada-123", ip: IP });
    const dump = await getDb().execute<{ row: string }>(
      sql`select row_to_json(t)::text as row from login_attempts t`,
    );
    expect(dump).toHaveLength(1);
    expect(dump[0]!.row).not.toContain("senha-errada-123");
    const [attempt] = await getDb().select().from(loginAttempts);
    expect(attempt).toMatchObject({ ip: IP, email: ADMIN_EMAIL, success: false });
  });

  it("apaga tentativas com mais de 24 horas", async () => {
    await createUser();
    await getDb()
      .insert(loginAttempts)
      .values({ ip: IP, email: ADMIN_EMAIL, success: false, createdAt: new Date(Date.now() - 25 * 60 * MIN) });
    await login({ email: ADMIN_EMAIL, password: ADMIN_PASSWORD, ip: IP });
    const rows = await getDb().select().from(loginAttempts);
    expect(rows).toHaveLength(1);
    expect(rows[0]!.success).toBe(true);
  });
});
