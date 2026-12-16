import "server-only";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";

import { SESSION_COOKIE_NAME, sessionCookieAttributes } from "./cookie-config";
import { invalidateSession, validateSessionToken, type ValidSession } from "./session";

/**
 * Sessão da redatora na requisição atual, ou null. Toda Server Action e todo Route Handler do
 * painel chama isto no próprio corpo, sem depender do proxy.
 */
export async function getAdminSession(): Promise<ValidSession | null> {
  const token = (await cookies()).get(SESSION_COOKIE_NAME)?.value;
  if (!token) return null;
  const result = await validateSessionToken(token);
  if (!result || result.user.role !== "admin") return null;
  return result;
}

/** Para páginas do painel: sem sessão válida, manda para o login. */
export async function requireAdminPage(): Promise<ValidSession> {
  const session = await getAdminSession();
  if (!session) redirect("/admin/login");
  return session;
}

export async function setSessionCookie(token: string) {
  (await cookies()).set(SESSION_COOKIE_NAME, token, sessionCookieAttributes());
}

/** Invalida a sessão no banco e apaga o cookie. */
export async function endCurrentSession() {
  const store = await cookies();
  const token = store.get(SESSION_COOKIE_NAME)?.value;
  if (token) await invalidateSession(token);
  store.set(SESSION_COOKIE_NAME, "", { ...sessionCookieAttributes(), maxAge: 0 });
}
