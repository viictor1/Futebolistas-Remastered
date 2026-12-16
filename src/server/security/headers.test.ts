import { describe, expect, it } from "vitest";

import { securityHeaders } from "./headers";

describe("securityHeaders", () => {
  it("inclui o nonce na CSP, sem unsafe-inline nem unsafe-eval em produção", () => {
    const headers = securityHeaders({ nonce: "abc123", isDev: false });
    const csp = headers["Content-Security-Policy"];

    expect(csp).toContain("'nonce-abc123'");
    expect(csp).toContain("script-src");
    expect(csp).not.toContain("unsafe-inline");
    expect(csp).not.toContain("unsafe-eval");
    expect(csp).toContain("frame-ancestors 'none'");
    expect(csp).toContain("object-src 'none'");
    expect(csp).toContain("base-uri 'self'");
    expect(csp).toContain("form-action 'self'");
    expect(csp).toContain("upgrade-insecure-requests");
  });

  it("permite unsafe-eval só em desenvolvimento, e não exige upgrade-insecure-requests", () => {
    const headers = securityHeaders({ nonce: "abc123", isDev: true });
    const csp = headers["Content-Security-Policy"];

    expect(csp).toContain("'unsafe-eval'");
    expect(csp).not.toContain("upgrade-insecure-requests");
  });

  it("define HSTS com um ano ou mais e includeSubDomains", () => {
    const headers = securityHeaders({ nonce: "abc123", isDev: false });
    const hsts = headers["Strict-Transport-Security"] ?? "";

    expect(hsts).toMatch(/includeSubDomains/);
    const maxAge = Number(/max-age=(\d+)/.exec(hsts)?.[1]);
    expect(maxAge).toBeGreaterThanOrEqual(31536000);
  });

  it("define os demais cabeçalhos restritivos", () => {
    const headers = securityHeaders({ nonce: "abc123", isDev: false });

    expect(headers["X-Content-Type-Options"]).toBe("nosniff");
    expect(headers["X-Frame-Options"]).toBe("DENY");
    expect(headers["Referrer-Policy"]).toBe("strict-origin-when-cross-origin");
    expect(headers["Permissions-Policy"]).toContain("camera=()");
    expect(headers["Permissions-Policy"]).toContain("microphone=()");
    expect(headers["Permissions-Policy"]).toContain("geolocation=()");
  });
});
