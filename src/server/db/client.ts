import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";

import { getEnv } from "@/server/env";

import * as schema from "./schema";

export function createDb(url: string) {
  const client = postgres(url, {
    // O pooler do Neon (PgBouncer em modo transação) não aceita prepared statements nomeados.
    prepare: false,
    max: 5,
    idle_timeout: 20,
    onnotice: () => {},
  });
  return drizzle({ client, schema, casing: "snake_case" });
}

export type Db = ReturnType<typeof createDb>;

let db: Db | undefined;

export function getDb(): Db {
  db ??= createDb(getEnv().DATABASE_URL);
  return db;
}

export async function closeDb() {
  await db?.$client.end();
  db = undefined;
}
