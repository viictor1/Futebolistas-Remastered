import { describe, expect, it } from "vitest";

import { evaluateLockout, RATE_LIMIT } from "./rate-limit";

const MIN = 60_000;
const now = new Date("2026-12-16T12:00:00Z");
const ago = (minutes: number) => new Date(now.getTime() - minutes * MIN);

describe("evaluateLockout", () => {
  it("usa 5 tentativas em 15 minutos e bloqueio de 15 minutos", () => {
    expect(RATE_LIMIT).toEqual({ maxFailures: 5, windowMs: 15 * MIN, lockoutMs: 15 * MIN });
  });

  it("libera com menos de 5 falhas", () => {
    expect(evaluateLockout([ago(1), ago(2), ago(3), ago(4)], now)).toEqual({ blocked: false });
  });

  it("bloqueia com 5 falhas dentro de 15 minutos", () => {
    const result = evaluateLockout([ago(0), ago(1), ago(2), ago(3), ago(4)], now);
    expect(result).toEqual({ blocked: true, retryAfterMs: 15 * MIN });
  });

  it("o bloqueio dura 15 minutos a partir da quinta falha", () => {
    const failures = [ago(10), ago(11), ago(12), ago(13), ago(24)];
    expect(evaluateLockout(failures, now)).toEqual({ blocked: true, retryAfterMs: 5 * MIN });
  });

  it("não bloqueia se as 5 falhas estão espalhadas em mais de 15 minutos", () => {
    expect(evaluateLockout([ago(0), ago(1), ago(2), ago(3), ago(16)], now)).toEqual({
      blocked: false,
    });
  });

  it("libera depois do prazo", () => {
    const failures = [ago(15), ago(16), ago(17), ago(18), ago(19)];
    expect(evaluateLockout(failures, now)).toEqual({ blocked: false });
  });

  it("não depende da ordem da lista", () => {
    const result = evaluateLockout([ago(4), ago(0), ago(3), ago(1), ago(2)], now);
    expect(result.blocked).toBe(true);
  });
});
