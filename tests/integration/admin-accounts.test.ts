import { describe, expect, it } from "vitest";

import { createAdmin, resetPassword } from "@/server/auth/admin-accounts";
import { login } from "@/server/auth/login";
import { createSession, validateSessionToken } from "@/server/auth/session";
import { getDb } from "@/server/db/client";
import { users } from "@/server/db/schema";

const input = { name: "Ana Julia", email: "Ana@Futebolistas.com.br", password: "senha-forte-da-redatora" };

describe("contas de admin (scripts de linha de comando)", () => {
  it("cria a conta da redatora com e-mail normalizado e senha em hash", async () => {
    const result = await createAdmin(input);
    expect(result.ok).toBe(true);
    const [user] = await getDb().select().from(users);
    expect(user).toMatchObject({ email: "ana@futebolistas.com.br", role: "admin", name: "Ana Julia" });
    expect(user!.passwordHash).toMatch(/^\$argon2id\$/);
    expect(user!.passwordHash).not.toContain(input.password);
  });

  it("recusa senha curta, e-mail inválido e nome vazio", async () => {
    const result = await createAdmin({ name: " ", email: "nao-e-email", password: "curta" });
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(Object.keys(result.errors).sort()).toEqual(["email", "name", "password"]);
    expect(await getDb().select().from(users)).toHaveLength(0);
  });

  it("recusa e-mail repetido", async () => {
    await createAdmin(input);
    const result = await createAdmin({ ...input, email: "ana@futebolistas.com.br" });
    expect(result).toEqual({ ok: false, errors: { email: ["Já existe uma conta com esse e-mail."] } });
  });

  it("troca a senha e derruba as sessões abertas", async () => {
    await createAdmin(input);
    const [user] = await getDb().select().from(users);
    const { token } = await createSession(user!.id);

    const result = await resetPassword({ email: "ana@futebolistas.com.br", password: "nova-senha-bem-forte" });
    expect(result.ok).toBe(true);
    expect(await validateSessionToken(token)).toBeNull();

    const old = await login({ email: input.email, password: input.password, ip: "203.0.113.1" });
    expect(old.ok).toBe(false);
    const fresh = await login({ email: input.email, password: "nova-senha-bem-forte", ip: "203.0.113.1" });
    expect(fresh.ok).toBe(true);
  });

  it("recusa trocar senha de conta inexistente ou com senha fraca", async () => {
    expect((await resetPassword({ email: "nao@existe.com", password: "nova-senha-bem-forte" })).ok).toBe(false);
    await createAdmin(input);
    expect((await resetPassword({ email: input.email, password: "curta" })).ok).toBe(false);
  });
});
