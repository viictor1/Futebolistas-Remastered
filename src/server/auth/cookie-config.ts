import { SESSION_TTL_MS } from "./session-ttl";

/**
 * `__Host-` obriga o navegador a aceitar o cookie só com Secure, Path=/ e sem Domain, o que
 * impede subdomínios de sobrescrevê-lo.
 */
export const SESSION_COOKIE_NAME = "__Host-sessao";

export function sessionCookieAttributes() {
  return {
    httpOnly: true,
    secure: true,
    sameSite: "lax" as const,
    path: "/",
    maxAge: Math.floor(SESSION_TTL_MS / 1000),
  };
}
