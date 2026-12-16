import { describe, expect, it } from "vitest";

import { generateSessionToken, hashSessionToken, isWellFormedSessionToken } from "./token";

describe("token de sessão", () => {
  it("gera 32 bytes aleatórios em base64url", () => {
    const token = generateSessionToken();
    expect(token).toMatch(/^[A-Za-z0-9_-]{43}$/);
    expect(Buffer.from(token, "base64url")).toHaveLength(32);
    expect(generateSessionToken()).not.toBe(token);
  });

  it("guarda só o SHA-256 em hexadecimal, diferente do token", () => {
    const token = generateSessionToken();
    const hash = hashSessionToken(token);
    expect(hash).toMatch(/^[0-9a-f]{64}$/);
    expect(hash).not.toContain(token);
    expect(hashSessionToken(token)).toBe(hash);
  });

  it("reconhece apenas tokens bem formados", () => {
    expect(isWellFormedSessionToken(generateSessionToken())).toBe(true);
    expect(isWellFormedSessionToken("")).toBe(false);
    expect(isWellFormedSessionToken("curto")).toBe(false);
    expect(isWellFormedSessionToken("a".repeat(42) + "=")).toBe(false);
    expect(isWellFormedSessionToken("a".repeat(500))).toBe(false);
  });
});
