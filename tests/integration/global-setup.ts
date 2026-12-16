import postgres from "postgres";

import { runMigrations } from "@/server/db/migrate";

import { TEST_DATABASE_URL } from "../support/test-db";

/** Recria o schema do banco de teste do zero e aplica todas as migrations. */
export default async function setup() {
  const sql = postgres(TEST_DATABASE_URL, { max: 1, onnotice: () => {} });
  try {
    await sql`select 1`;
  } catch {
    throw new Error(
      "Não consegui conectar no Postgres de teste. Rode `pnpm db:up` e tente de novo.",
    );
  }
  await sql`drop schema if exists public cascade`;
  await sql`drop schema if exists drizzle cascade`;
  await sql`create schema public`;
  await sql.end();

  await runMigrations(TEST_DATABASE_URL);
}
