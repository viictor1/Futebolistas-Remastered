import { sql } from "drizzle-orm";

import { closeDb as close, getDb } from "@/server/db/client";

export async function resetDatabase() {
  await getDb().execute(
    sql`truncate table login_attempts, sessions, articles, sections, users restart identity cascade`,
  );
}

export const closeDb = close;
