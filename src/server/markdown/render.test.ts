import { describe, expect, it } from "vitest";

import { renderMarkdown } from "./render";

describe("renderMarkdown", () => {
  it("renderiza Markdown comum e GFM", async () => {
    const html = await renderMarkdown("# Título\n\nTexto **forte** e _ênfase_.\n\n- um\n- dois\n\n| a | b |\n|---|---|\n| 1 | 2 |\n\n~~riscado~~");
    expect(html).toContain("<h1>Título</h1>");
    expect(html).toContain("<strong>forte</strong>");
    expect(html).toContain("<li>um</li>");
    expect(html).toContain("<table>");
    expect(html).toContain("<del>riscado</del>");
  });

  it("links externos ganham rel seguro", async () => {
    const html = await renderMarkdown("[CBF](https://www.cbf.com.br)");
    expect(html).toContain('href="https://www.cbf.com.br"');
    expect(html).toContain('rel="nofollow noopener noreferrer"');
  });

  const payloads: Array<[string, string]> = [
    ["script cru", "<script>alert(1)</script>"],
    ["img com onerror", '<img src=x onerror="alert(1)">'],
    ["svg com onload", '<svg onload="alert(1)"></svg>'],
    ["iframe", '<iframe src="https://evil.example"></iframe>'],
    ["link javascript:", "[clique](javascript:alert(1))"],
    ["link javascript: ofuscado", "[clique](JaVaScRiPt:alert(1))"],
    ["link com entidade", "[clique](&#106;avascript:alert(1))"],
    ["imagem javascript:", "![x](javascript:alert(1))"],
    ["link data:", "[x](data:text/html;base64,PHNjcmlwdD5hbGVydCgxKTwvc2NyaXB0Pg==)"],
    ["autolink javascript", "<javascript:alert(1)>"],
    ["style", "<style>body{display:none}</style>"],
    ["form", '<form action="https://evil.example"><input name=x></form>'],
    ["atributo em html inline", '<a href="#" onclick="alert(1)">x</a>'],
  ];

  for (const [name, payload] of payloads) {
    it(`neutraliza XSS: ${name}`, async () => {
      const html = await renderMarkdown(`Antes\n\n${payload}\n\nDepois`);
      expect(html).not.toMatch(/<script|<iframe|<svg|<style|<form|<input/i);
      expect(html).not.toMatch(/\son\w+=/i);
      expect(html).not.toMatch(/(href|src)="\s*(javascript|data):/i);
      expect(html).toContain("Antes");
      expect(html).toContain("Depois");
    });
  }

  it("prefixa ids gerados para não colidir com ids da página", async () => {
    const html = await renderMarkdown("Nota[^1]\n\n[^1]: rodapé");
    expect(html).not.toMatch(/id="(?!user-content-)/);
  });
});
