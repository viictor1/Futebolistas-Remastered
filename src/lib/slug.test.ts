import { describe, expect, it } from "vitest";

import { optionalSlugField, slugify, slugSchema } from "./slug";

describe("slugify", () => {
  it("gera slug minúsculo, sem acentos e com hífens", () => {
    expect(slugify("Política do Futebol Feminino")).toBe("politica-do-futebol-feminino");
    expect(slugify("  CBF & Federações: o que muda?  ")).toBe("cbf-federacoes-o-que-muda");
    expect(slugify("Ação--Reação___2026")).toBe("acao-reacao-2026");
  });

  it("devolve vazio quando não sobra nada", () => {
    expect(slugify("!!!")).toBe("");
  });

  it("corta em 120 caracteres sem hífen no fim", () => {
    const slug = slugify(`${"a".repeat(119)} b`);
    expect(slug.length).toBeLessThanOrEqual(120);
    expect(slug.endsWith("-")).toBe(false);
  });
});

describe("slugSchema", () => {
  it("aceita só minúsculas, números e hífens simples", () => {
    expect(slugSchema.safeParse("politica-2026").success).toBe(true);
    for (const bad of ["", "Politica", "com espaço", "-inicio", "fim-", "duplo--hifen", "acentuação", "../etc", "a".repeat(121)]) {
      expect(slugSchema.safeParse(bad).success, bad).toBe(false);
    }
  });
});

describe("optionalSlugField", () => {
  it("aceita vazio ou slug válido", () => {
    expect(optionalSlugField.safeParse("").success).toBe(true);
    expect(optionalSlugField.safeParse("  politica  ").data).toBe("politica");
    expect(optionalSlugField.safeParse("Politica").success).toBe(false);
  });
});
