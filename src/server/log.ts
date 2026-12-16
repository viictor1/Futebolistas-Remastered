const REMOVED = "[removido]";
const SENSITIVE_KEY = /pass|senha|token|cookie|authorization|secret|hash|credential/i;
const SESSION_COOKIE_VALUE = /(__Host-sessao=)[^;\s]+/g;
const URL_PASSWORD = /(\b[a-z][a-z0-9+.-]*:\/\/[^:/\s@]+:)[^@\s]+@/gi;

/** Remove senhas, tokens, cookies e credenciais de URLs antes de qualquer log. */
export function redact(value: unknown, depth = 0): unknown {
  if (depth > 6) return REMOVED;
  if (typeof value === "string") {
    return value.replace(SESSION_COOKIE_VALUE, `$1${REMOVED}`).replace(URL_PASSWORD, `$1${REMOVED}@`);
  }
  if (Array.isArray(value)) return value.map((item) => redact(item, depth + 1));
  if (value && typeof value === "object") {
    return Object.fromEntries(
      Object.entries(value).map(([key, item]) => [
        key,
        SENSITIVE_KEY.test(key) ? REMOVED : redact(item, depth + 1),
      ]),
    );
  }
  return value;
}

/** Log de erro no servidor. Nada daqui chega ao usuário. */
export function logError(context: string, error: unknown, extra?: Record<string, unknown>) {
  const err =
    error instanceof Error
      ? { name: error.name, message: error.message, stack: error.stack }
      : { message: String(error) };
  console.error(JSON.stringify(redact({ level: "error", context, error: err, ...extra })));
}
