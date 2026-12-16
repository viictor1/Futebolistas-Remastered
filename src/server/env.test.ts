import { describe, expect, it } from "vitest";

import { parseEnv } from "./env";

const base = {
  DATABASE_URL: "postgres://u:p@localhost:5434/db",
  APP_URL: "http://localhost:3000",
};

describe("parseEnv", () => {
  it("aceita a configuração local mínima e aplica os padrões", () => {
    const env = parseEnv({ ...base, NODE_ENV: "development" });
    expect(env.STORAGE_DRIVER).toBe("local");
    expect(env.UPLOAD_DIR).toBe(".data/uploads");
    expect(env.APP_URL).toBe("http://localhost:3000");
  });

  it("remove a barra final da APP_URL", () => {
    expect(parseEnv({ ...base, APP_URL: "http://localhost:3000/" }).APP_URL).toBe(
      "http://localhost:3000",
    );
  });

  it("recusa configuração sem DATABASE_URL sem vazar valores na mensagem", () => {
    const run = () => parseEnv({ APP_URL: "http://segredo-local:3000" });
    expect(run).toThrow(/DATABASE_URL/);
    expect(run).not.toThrow(/segredo-local/);
  });

  it("exige https e Vercel Blob em produção", () => {
    expect(() =>
      parseEnv({ ...base, NODE_ENV: "production", STORAGE_DRIVER: "blob", BLOB_READ_WRITE_TOKEN: "x" }),
    ).toThrow(/APP_URL/);
    expect(() =>
      parseEnv({ ...base, NODE_ENV: "production", APP_URL: "https://exemplo.com.br" }),
    ).toThrow(/STORAGE_DRIVER/);
    expect(() =>
      parseEnv({
        ...base,
        NODE_ENV: "production",
        APP_URL: "https://exemplo.com.br",
        STORAGE_DRIVER: "blob",
      }),
    ).toThrow(/BLOB_READ_WRITE_TOKEN/);
  });

  it("permite produção local (testes e2e) quando ALLOW_INSECURE_LOCALHOST=1", () => {
    const env = parseEnv({ ...base, NODE_ENV: "production", ALLOW_INSECURE_LOCALHOST: "1" });
    expect(env.APP_URL).toBe("http://localhost:3000");
  });
});
