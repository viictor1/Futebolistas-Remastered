/**
 * Substituto de `next/headers` para chamar Server Actions fora do servidor do Next.
 * Só o contexto da requisição é simulado. O banco é o Postgres de teste de verdade.
 */
type CookieOptions = Record<string, unknown>;
type StoredCookie = { name: string; value: string; options: CookieOptions };

const jar = new Map<string, StoredCookie>();
let requestHeaders = new Headers();

export const cookieJar = {
  get: (name: string) => jar.get(name),
  set: (name: string, value: string, options: CookieOptions = {}) =>
    jar.set(name, { name, value, options }),
  clear: () => jar.clear(),
};

export function setRequestHeaders(init: Record<string, string>) {
  requestHeaders = new Headers(init);
}

export function resetNextRequest() {
  jar.clear();
  requestHeaders = new Headers({ "x-real-ip": "203.0.113.50" });
}

export async function cookies() {
  return {
    get: (name: string) => {
      const c = jar.get(name);
      return c && c.value !== "" ? { name, value: c.value } : undefined;
    },
    has: (name: string) => jar.has(name),
    set: (name: string, value: string, options: CookieOptions = {}) => {
      jar.set(name, { name, value, options });
    },
    delete: (name: string) => {
      jar.set(name, { name, value: "", options: { maxAge: 0 } });
    },
  };
}

export async function headers() {
  return requestHeaders;
}
