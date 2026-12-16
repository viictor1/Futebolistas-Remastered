import { describe, expect, it } from "vitest";

import { SESSION_COOKIE_NAME, sessionCookieAttributes } from "./cookie-config";

describe("cookie de sessão", () => {
  it("usa o prefixo __Host-", () => {
    expect(SESSION_COOKIE_NAME.startsWith("__Host-")).toBe(true);
  });

  it("é HttpOnly, Secure, SameSite=Lax, sem domínio, no caminho / e dura 7 dias", () => {
    expect(sessionCookieAttributes()).toEqual({
      httpOnly: true,
      secure: true,
      sameSite: "lax",
      path: "/",
      maxAge: 7 * 24 * 60 * 60,
    });
  });
});
