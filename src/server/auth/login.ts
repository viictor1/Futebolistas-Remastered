import { and, desc, eq, gt, lt } from "drizzle-orm";

import { getDb } from "@/server/db/client";
import { loginAttempts, users } from "@/server/db/schema";

import { DUMMY_PASSWORD_HASH, verifyPassword } from "./password";
import { evaluateLockout, RATE_LIMIT } from "./rate-limit";
import { createSession } from "./session";

export const INVALID_CREDENTIALS = "invalid_credentials";

export type LoginResult =
  | { ok: true; token: string; expiresAt: Date; userId: string }
  | { ok: false; reason: typeof INVALID_CREDENTIALS }
  | { ok: false; reason: "rate_limited"; retryAfterSeconds: number };

const DAY = 24 * 3_600_000;
/** Falhas mais antigas que isso não influenciam o bloqueio (janela + duração do bloqueio). */
const LOOKBACK_MS = RATE_LIMIT.windowMs + RATE_LIMIT.lockoutMs;
const MAX_FAILURES_READ = 50;

export function normalizeEmail(email: string) {
  return email.trim().toLowerCase();
}

async function recentFailures(column: typeof loginAttempts.ip | typeof loginAttempts.email, value: string, now: Date) {
  const rows = await getDb()
    .select({ createdAt: loginAttempts.createdAt })
    .from(loginAttempts)
    .where(
      and(
        eq(column, value),
        eq(loginAttempts.success, false),
        gt(loginAttempts.createdAt, new Date(now.getTime() - LOOKBACK_MS)),
      ),
    )
    .orderBy(desc(loginAttempts.createdAt))
    .limit(MAX_FAILURES_READ);
  return rows.map((r) => r.createdAt);
}

async function lockoutFor(ip: string, email: string, now: Date) {
  const [byIp, byEmail] = await Promise.all([
    recentFailures(loginAttempts.ip, ip, now),
    recentFailures(loginAttempts.email, email, now),
  ]);
  const statuses = [evaluateLockout(byIp, now), evaluateLockout(byEmail, now)];
  const retryAfterMs = Math.max(0, ...statuses.map((s) => (s.blocked ? s.retryAfterMs : 0)));
  return retryAfterMs > 0 ? retryAfterMs : null;
}

async function recordAttempt(ip: string, email: string, success: boolean, now: Date) {
  await getDb().insert(loginAttempts).values({ ip, email, success, createdAt: now });
}

/**
 * Autentica a redatora. E-mail inexistente e senha errada têm a mesma resposta e custo parecido
 * (a senha é conferida contra um hash falso). Bloqueios valem por IP e por e-mail, e durante o
 * bloqueio a senha nem é conferida.
 */
export async function login(
  input: { email: string; password: string; ip: string },
  now = new Date(),
): Promise<LoginResult> {
  const email = normalizeEmail(input.email);
  const db = getDb();

  await db.delete(loginAttempts).where(lt(loginAttempts.createdAt, new Date(now.getTime() - DAY)));

  const retryAfterMs = await lockoutFor(input.ip, email, now);
  if (retryAfterMs !== null) {
    return { ok: false, reason: "rate_limited", retryAfterSeconds: Math.ceil(retryAfterMs / 1000) };
  }

  const [user] = await db
    .select({ id: users.id, passwordHash: users.passwordHash })
    .from(users)
    .where(eq(users.email, email))
    .limit(1);

  const passwordOk = await verifyPassword(user?.passwordHash ?? DUMMY_PASSWORD_HASH, input.password);
  if (!user || !passwordOk) {
    await recordAttempt(input.ip, email, false, now);
    return { ok: false, reason: INVALID_CREDENTIALS };
  }

  await recordAttempt(input.ip, email, true, now);
  const session = await createSession(user.id, now);
  return { ok: true, userId: user.id, ...session };
}
