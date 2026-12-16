import { NextResponse, type NextRequest } from "next/server";

import { SESSION_COOKIE_NAME, sessionCookieAttributes } from "./server/auth/cookie-config";
import { isWellFormedSessionToken } from "./server/auth/token";

/**
 * O proxy NÃO protege o painel: cada página, Server Action e Route Handler confere a sessão
 * por conta própria. Aqui só renovamos o prazo do cookie enquanto a redatora navega no painel,
 * já que Server Components não podem gravar cookies. A validade real fica no banco.
 */
export function proxy(request: NextRequest) {
  const response = NextResponse.next();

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
