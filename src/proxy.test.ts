import { NextRequest } from "next/server";
import { describe, expect, it } from "vitest";

import { proxy } from "./proxy";
import { SESSION_COOKIE_NAME } from "./server/auth/cookie-config";
import { generateSessionToken } from "./server/auth/token";

function request(path: string, init: { cookie?: string; method?: string } = {}) {
  const headers = new Headers();
  if (init.cookie) headers.set("cookie", `${SESSION_COOKIE_NAME}=${init.cookie}`);
  return new NextRequest(new URL(path, "http://localhost:3000"), {
    method: init.method ?? "GET",
    headers,
  });
}

function sessionSetCookie(response: Response) {
  return response.headers
    .getSetCookie()
    .find((c) => c.startsWith(`${SESSION_COOKIE_NAME}=`));
}

describe("proxy: cabeçalhos de segurança", () => {
  it("aplica a CSP e os demais cabeçalhos em página pública e no painel", () => {
    for (const path of ["/", "/admin"]) {
      const response = proxy(request(path));
      expect(response.headers.get("Content-Security-Policy")).toMatch(/nonce-/);
      expect(response.headers.get("Strict-Transport-Security")).toMatch(/max-age=\d+/);
      expect(response.headers.get("X-Content-Type-Options")).toBe("nosniff");
      expect(response.headers.get("X-Frame-Options")).toBe("DENY");
    }
  });

  it("gera um nonce novo a cada requisição", () => {
    const nonceOf = (response: Response) =>
      /'nonce-([^']+)'/.exec(response.headers.get("Content-Security-Policy") ?? "")?.[1];

    const first = nonceOf(proxy(request("/")));
    const second = nonceOf(proxy(request("/")));

    expect(first).toBeDefined();
    expect(first).not.toBe(second);
  });

  it("repassa a mesma CSP na requisição, de onde o Next tira o nonce dos scripts que injeta", () => {
    const response = proxy(request("/"));
    const csp = response.headers.get("Content-Security-Policy");

    expect(response.headers.get("x-middleware-request-content-security-policy")).toBe(csp);
  });
});

describe("proxy: renovação do cookie de sessão", () => {
  it("renova o cookie por mais 7 dias ao navegar no painel", () => {
    const token = generateSessionToken();
    const cookie = sessionSetCookie(proxy(request("/admin", { cookie: token })));
    expect(cookie).toBeDefined();
    expect(cookie).toContain(`${SESSION_COOKIE_NAME}=${token}`);
    expect(cookie).toMatch(/Max-Age=604800/i);
    expect(cookie).toMatch(/HttpOnly/i);
    expect(cookie).toMatch(/Secure/i);
    expect(cookie).toMatch(/SameSite=Lax/i);
    expect(cookie).toMatch(/Path=\//i);
    expect(cookie).not.toMatch(/Domain=/i);
  });

  it("não mexe no cookie fora do painel, sem cookie ou com token malformado", () => {
    const token = generateSessionToken();
    expect(sessionSetCookie(proxy(request("/", { cookie: token })))).toBeUndefined();
    expect(sessionSetCookie(proxy(request("/admin")))).toBeUndefined();
    expect(sessionSetCookie(proxy(request("/admin", { cookie: "lixo" })))).toBeUndefined();
  });

  it("não renova em requisições que não são GET", () => {
    const token = generateSessionToken();
    expect(
      sessionSetCookie(proxy(request("/admin", { cookie: token, method: "POST" }))),
    ).toBeUndefined();
  });
});
