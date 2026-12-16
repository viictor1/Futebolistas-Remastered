const MINUTE = 60_000;

export const RATE_LIMIT = {
  maxFailures: 5,
  windowMs: 15 * MINUTE,
  lockoutMs: 15 * MINUTE,
} as const;

export type LockoutStatus = { blocked: false } | { blocked: true; retryAfterMs: number };

/**
 * Decide se uma chave (IP ou e-mail) está bloqueada a partir dos horários das falhas.
 * Bloqueia quando há 5 falhas num intervalo de até 15 minutos, por 15 minutos contados da
 * falha mais recente desse grupo. Tentativas feitas durante o bloqueio não são registradas.
 */
export function evaluateLockout(failures: readonly Date[], now: Date): LockoutStatus {
  const { maxFailures, windowMs, lockoutMs } = RATE_LIMIT;
  const times = failures.map((d) => d.getTime()).sort((a, b) => b - a);
  const nowMs = now.getTime();

  for (let i = 0; i + maxFailures - 1 < times.length; i++) {
    const latest = times[i]!;
    const until = latest + lockoutMs;
    // A lista está em ordem decrescente: daqui em diante nenhum grupo bloqueia mais.
    if (until <= nowMs) break;
    const oldestInGroup = times[i + maxFailures - 1]!;
    if (latest - oldestInGroup <= windowMs) {
      return { blocked: true, retryAfterMs: until - nowMs };
    }
  }
  return { blocked: false };
}
