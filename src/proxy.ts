import { NextResponse, type NextRequest } from "next/server";

import { SESSION_COOKIE_NAME, sessionCookieAttributes } from "./server/auth/cookie-config";
import { isWellFormedSessionToken } from "./server/auth/token";
import { securityHeaders } from "./server/security/headers";

/**
 * O proxy NÃO protege o painel: cada página, Server Action e Route Handler confere a sessão
 * por conta própria. Aqui só renovamos o prazo do cookie enquanto a redatora navega no painel,
 * já que Server Components não podem gravar cookies. A validade real fica no banco.
 *
 * Também gera o nonce da CSP a cada requisição: precisa ir tanto na resposta (cabeçalho que o
 * navegador aplica) quanto na requisição. Na requisição, o Next tira o nonce do próprio
 * cabeçalho `Content-Security-Policy` para aplicá-lo nos scripts que injeta durante o render;
 * `x-nonce` é para o nosso código ler (ver content-security-policy.md).
 */
export function proxy(request: NextRequest) {
  const nonce = Buffer.from(crypto.randomUUID()).toString("base64");
  const headers = securityHeaders({ nonce, isDev: process.env.NODE_ENV === "development" });

  const requestHeaders = new Headers(request.headers);
  requestHeaders.set("x-nonce", nonce);
  requestHeaders.set("Content-Security-Policy", headers["Content-Security-Policy"]);

  const response = NextResponse.next({ request: { headers: requestHeaders } });
  for (const [key, value] of Object.entries(headers)) {
    response.headers.set(key, value);
  }

  const token = request.cookies.get(SESSION_COOKIE_NAME)?.value;
  const inPanel = request.nextUrl.pathname === "/admin" || request.nextUrl.pathname.startsWith("/admin/");
  if (token && inPanel && request.method === "GET" && isWellFormedSessionToken(token)) {
    response.cookies.set(SESSION_COOKIE_NAME, token, sessionCookieAttributes());
  }

  return response;
}

export const config = {
  matcher: [
    {
      source: "/((?!_next/static|_next/image|favicon.ico).*)",
      missing: [
        { type: "header", key: "next-router-prefetch" },
        { type: "header", key: "purpose", value: "prefetch" },
      ],
    },
  ],
};
