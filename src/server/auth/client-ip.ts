import { isIP } from "node:net";

export const UNKNOWN_IP = "desconhecido";

/**
 * IP do cliente a partir dos cabeçalhos do proxy. Na Vercel, `x-real-ip` e `x-forwarded-for`
 * são definidos pela própria plataforma, e o cliente não consegue falsificá-los. Fora da
 * Vercel, o proxy na frente do app precisa sobrescrever esses cabeçalhos.
 */
export function clientIpFromHeaders(headers: Headers): string {
  const candidates = [
    headers.get("x-real-ip"),
    headers.get("x-forwarded-for")?.split(",")[0],
  ];
  for (const candidate of candidates) {
    const value = candidate?.trim();
    if (value && isIP(value)) return value;
  }
  return UNKNOWN_IP;
}
