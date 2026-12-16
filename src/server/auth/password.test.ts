import { describe, expect, it } from "vitest";

import { DUMMY_PASSWORD_HASH, hashPassword, passwordSchema, verifyPassword } from "./password";

describe("senha", () => {
  it("exige no mínimo 12 e no máximo 256 caracteres", () => {
    expect(passwordSchema.safeParse("a".repeat(11)).success).toBe(false);
    expect(passwordSchema.safeParse("a".repeat(12)).success).toBe(true);
    expect(passwordSchema.safeParse("a".repeat(257)).success).toBe(false);
  });

  it("gera hash Argon2id e confere a senha", async () => {
    const hash = await hashPassword("uma senha bem longa");
    expect(hash).toMatch(/^\$argon2id\$v=19\$m=19456,t=2,p=1\$/);
    expect(await verifyPassword(hash, "uma senha bem longa")).toBe(true);
    expect(await verifyPassword(hash, "outra senha qualquer")).toBe(false);
  });

  it("não lança erro com hash corrompido, só recusa", async () => {
    expect(await verifyPassword("lixo", "uma senha bem longa")).toBe(false);
  });

  it("o hash falso usa os mesmos parâmetros, para igualar o tempo de resposta", async () => {
    const real = await hashPassword("uma senha bem longa");
    const params = (hash: string) => hash.split("$").slice(1, 4).join("$");
    expect(params(DUMMY_PASSWORD_HASH)).toBe(params(real));
  });
});
