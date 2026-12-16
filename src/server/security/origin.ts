/**
 * Proteção contra CSRF nos Route Handlers que mudam dados: o cabeçalho Origin precisa ser
 * exatamente a origem do site (APP_URL). Sem Origin, a requisição é recusada.
 */
export function isSameOrigin(headers: Headers, appUrl: string): boolean {
  const origin = headers.get("origin");
  if (!origin || origin === "null") return false;
  try {
    return new URL(origin).origin === new URL(appUrl).origin;
  } catch {
    return false;
  }
}
