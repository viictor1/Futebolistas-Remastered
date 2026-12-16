type Options = { nonce: string; isDev: boolean };

/**
 * Cabeçalhos de segurança aplicados a toda resposta (ver CLAUDE.md). A CSP usa nonce por
 * requisição, por isso exige renderização dinâmica (ver DECISIONS.md, site público).
 * `'unsafe-eval'` só em desenvolvimento: o React usa `eval` para reconstruir stack traces no
 * navegador, e não é necessário em produção.
 */
export function securityHeaders({ nonce, isDev }: Options): Record<string, string> {
  const csp = [
    "default-src 'self'",
    `script-src 'self' 'nonce-${nonce}' 'strict-dynamic'${isDev ? " 'unsafe-eval'" : ""}`,
    `style-src 'self' 'nonce-${nonce}'`,
    "img-src 'self' blob: data: https://*.public.blob.vercel-storage.com",
    "font-src 'self'",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "frame-ancestors 'none'",
    ...(isDev ? [] : ["upgrade-insecure-requests"]),
  ].join("; ");

  return {
    "Content-Security-Policy": csp,
    "Strict-Transport-Security": "max-age=63072000; includeSubDomains",
    "X-Content-Type-Options": "nosniff",
    "X-Frame-Options": "DENY",
    "Referrer-Policy": "strict-origin-when-cross-origin",
    "Permissions-Policy": "camera=(), microphone=(), geolocation=(), browsing-topics=()",
  };
}
