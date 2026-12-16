import { spawn } from "node:child_process";

import { describe, expect, it } from "vitest";

import { login } from "@/server/auth/login";
import { getDb } from "@/server/db/client";
import { users } from "@/server/db/schema";

import { TEST_DATABASE_URL } from "../support/test-db";

/** Roda um script de `scripts/` como a redatora rodaria, com as respostas vindas do stdin. */
function runScript(script: string, answers: string[]) {
  return new Promise<{ code: number | null; output: string }>((resolve) => {
    const child = spawn("node_modules/.bin/tsx", [`scripts/${script}`], {
      env: { ...process.env, DATABASE_URL: TEST_DATABASE_URL, NODE_ENV: "development" },
      stdio: ["pipe", "pipe", "pipe"],
    });
    let output = "";
    child.stdout.on("data", (d) => (output += d));
    child.stderr.on("data", (d) => (output += d));
    child.on("close", (code) => resolve({ code, output }));
    child.stdin.end(answers.map((a) => `${a}\n`).join(""));
  });
}

const PASSWORD = "senha-forte-do-script";

describe("scripts de linha de comando", () => {
  it("pnpm create-admin cria a conta pedindo nome, e-mail e senha", async () => {
    const { code, output } = await runScript("create-admin.ts", [
      "Ana Julia",
      "Ana@Futebolistas.com.br",
      PASSWORD,
      PASSWORD,
    ]);
    expect(output).toContain("Conta criada para ana@futebolistas.com.br");
    expect(code).toBe(0);
    expect(output).not.toContain(PASSWORD);
    const [user] = await getDb().select().from(users);
    expect(user?.email).toBe("ana@futebolistas.com.br");
  });

  it("create-admin recusa senha curta e confirmação diferente", async () => {
    const short = await runScript("create-admin.ts", ["Ana", "ana@x.com", "curta", "curta"]);
    expect(short.code).toBe(1);
    expect(short.output).toContain("A senha precisa ter no mínimo 12 caracteres.");

    const mismatch = await runScript("create-admin.ts", ["Ana", "ana@x.com", PASSWORD, `${PASSWORD}x`]);
    expect(mismatch.code).toBe(1);
    expect(mismatch.output).toContain("As senhas não conferem.");
    expect(await getDb().select().from(users)).toHaveLength(0);
  });

  it("pnpm reset-password troca a senha", async () => {
    await runScript("create-admin.ts", ["Ana Julia", "ana@futebolistas.com.br", PASSWORD, PASSWORD]);
    const { code, output } = await runScript("reset-password.ts", [
      "ana@futebolistas.com.br",
      "outra-senha-bem-forte",
      "outra-senha-bem-forte",
    ]);
    expect(output).toContain("Senha trocada");
    expect(code).toBe(0);
    const result = await login({
      email: "ana@futebolistas.com.br",
      password: "outra-senha-bem-forte",
      ip: "203.0.113.9",
    });
    expect(result.ok).toBe(true);
  });

  it("reset-password falha para e-mail sem conta", async () => {
    const { code, output } = await runScript("reset-password.ts", ["nao@existe.com", PASSWORD, PASSWORD]);
    expect(code).toBe(1);
    expect(output).toContain("Nenhuma conta com esse e-mail.");
  });
});
