import postgres from "postgres";

import { e2eEnv } from "../../playwright.config";

import { ADMIN } from "./fixtures";

/**
 * Recria o banco e2e do zero, aplica as migrations e cria a conta da redatora.
 *
 * Roda no comando do `webServer`, antes do build: o Playwright sobe o `webServer` antes do
 * `globalSetup`, e com o banco vazio a home responderia 500 e o servidor nunca ficaria pronto.
 */
async function main() {
  Object.assign(process.env, e2eEnv);

  const sql = postgres(e2eEnv.DATABASE_URL, { max: 1, onnotice: () => {} });
  await sql`drop schema if exists public cascade`;
  await sql`drop schema if exists drizzle cascade`;
  await sql`create schema public`;
  await sql.end();

  const { runMigrations } = await import("@/server/db/migrate");
  await runMigrations(e2eEnv.DATABASE_URL);

  const { createAdmin } = await import("@/server/auth/admin-accounts");
  const result = await createAdmin(ADMIN);
  if (!result.ok) throw new Error(`Falha ao criar a conta e2e: ${JSON.stringify(result.errors)}`);

  const { closeDb } = await import("@/server/db/client");
  await closeDb();
}

main().catch((error: unknown) => {
  console.error("Falha ao preparar o banco e2e:", error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
