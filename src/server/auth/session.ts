import { and, eq, lt } from "drizzle-orm";

import { getDb } from "@/server/db/client";
import { sessions, users, type Session, type User } from "@/server/db/schema";

import { SESSION_TTL_MS } from "./session-ttl";
import { generateSessionToken, hashSessionToken, isWellFormedSessionToken } from "./token";

export { SESSION_TTL_MS };

const HOUR = 3_600_000;
/** A expiração é empurrada para frente no máximo uma vez por hora, para não escrever a cada request. */
const RENEW_AFTER_MS = HOUR;

export type SessionUser = Pick<User, "id" | "email" | "name" | "role">;
export type ValidSession = { session: Session; user: SessionUser };

export async function createSession(userId: string, now = new Date()) {
  const token = generateSessionToken();
  const expiresAt = new Date(now.getTime() + SESSION_TTL_MS);
  const db = getDb();
  // Faxina: sessões vencidas do mesmo usuário não servem para nada.
  await db.delete(sessions).where(and(eq(sessions.userId, userId), lt(sessions.expiresAt, now)));
  await db.insert(sessions).values({ id: hashSessionToken(token), userId, expiresAt, createdAt: now });
  return { token, expiresAt };
}

/**
 * Confere o token do cookie. Devolve a sessão e o usuário, ou null se o token for malformado,
 * desconhecido ou estiver vencido. Renova a expiração com o uso (janela deslizante de 7 dias).
 */
export async function validateSessionToken(
  token: string,
  now = new Date(),
): Promise<ValidSession | null> {
  if (!isWellFormedSessionToken(token)) return null;
  const db = getDb();
  const id = hashSessionToken(token);

  const [row] = await db
    .select({
      session: sessions,
      user: { id: users.id, email: users.email, name: users.name, role: users.role },
    })
    .from(sessions)
    .innerJoin(users, eq(users.id, sessions.userId))
    .where(eq(sessions.id, id))
    .limit(1);
  if (!row) return null;

  if (row.session.expiresAt.getTime() <= now.getTime()) {
    await db.delete(sessions).where(eq(sessions.id, id));
    return null;
  }

  const renewed = new Date(now.getTime() + SESSION_TTL_MS);
  if (renewed.getTime() - row.session.expiresAt.getTime() >= RENEW_AFTER_MS) {
    await db.update(sessions).set({ expiresAt: renewed }).where(eq(sessions.id, id));
    row.session.expiresAt = renewed;
  }
  return row;
}

export async function invalidateSession(token: string) {
  if (!isWellFormedSessionToken(token)) return;
  await getDb().delete(sessions).where(eq(sessions.id, hashSessionToken(token)));
}

export async function invalidateUserSessions(userId: string) {
  await getDb().delete(sessions).where(eq(sessions.userId, userId));
}
