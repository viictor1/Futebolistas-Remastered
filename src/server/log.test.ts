import { describe, expect, it, vi } from "vitest";

import { logError, redact } from "./log";

describe("redact", () => {
  it("esconde campos sensíveis em qualquer nível", () => {
    const input = {
      email: "ana@x.com",
      password: "segredo-123",
      nested: { sessionToken: "abc", Cookie: "__Host-sessao=xyz", passwordHash: "$argon2id$..." },
      headers: { authorization: "Bearer t" },
      list: [{ senha: "s" }],
    };
    expect(redact(input)).toEqual({
      email: "ana@x.com",
      password: "[removido]",
      nested: { sessionToken: "[removido]", Cookie: "[removido]", passwordHash: "[removido]" },
      headers: { authorization: "[removido]" },
      list: [{ senha: "[removido]" }],
    });
  });

  it("esconde valores de cookie de sessão e URLs com senha mesmo em texto livre", () => {
    expect(redact("cookie __Host-sessao=AbC_123-xyz; outro=1")).toBe("cookie __Host-sessao=[removido]; outro=1");
    expect(redact("postgres://user:senha@host/db")).toBe("postgres://user:[removido]@host/db");
  });
});

describe("logError", () => {
  it("registra contexto e erro sem dados sensíveis", () => {
    const spy = vi.spyOn(console, "error").mockImplementation(() => {});
    logError("salvar matéria", new Error("falhou em postgres://usuario:senha-url-7b2e@host/db"), {
      token: "tok-secreto-9f3c",
      id: "1",
    });
    const logged = String(spy.mock.calls[0]?.[0]);
    expect(logged).toContain("salvar matéria");
    expect(logged).toContain('"id":"1"');
    expect(logged).toContain('"token":"[removido]"');
    expect(logged).toContain("postgres://usuario:[removido]@host/db");
    expect(logged).not.toContain("tok-secreto-9f3c");
    expect(logged).not.toContain("senha-url-7b2e");
  });
});
