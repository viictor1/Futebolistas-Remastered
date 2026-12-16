import { expect, test } from "@playwright/test";

import { loginAsAdmin } from "./fixtures";

const REQUIRED_HEADERS = {
  "strict-transport-security": /max-age=\d+/,
  "x-content-type-options": "nosniff",
  "x-frame-options": "DENY",
  "referrer-policy": "strict-origin-when-cross-origin",
  "permissions-policy": /camera=\(\)/,
};

test("páginas públicas e do painel trazem os cabeçalhos de segurança", async ({ page }) => {
  await page.goto("/");
  await loginAsAdmin(page);

  for (const path of ["/", "/historia", "/admin/login", "/admin"]) {
    const response = await page.goto(path);
    const headers = response!.headers();

    const csp = headers["content-security-policy"];
    expect(csp, `CSP ausente em ${path}`).toBeDefined();
    expect(csp).toMatch(/nonce-/);
    expect(csp).not.toContain("unsafe-inline");
    expect(csp).toContain("frame-ancestors 'none'");

    for (const [name, expected] of Object.entries(REQUIRED_HEADERS)) {
      expect(headers[name], `${name} ausente em ${path}`).toMatch(expected);
    }
  }
});

test("os scripts do Next rodam sob a CSP, sem violação", async ({ page }) => {
  const violations: string[] = [];
  page.on("console", (message) => {
    if (message.text().toLowerCase().includes("content security policy")) {
      violations.push(message.text());
    }
  });

  for (const path of ["/", "/admin/login"]) {
    await page.goto(path);
    // `self.__next_f` só existe se os scripts inline do Next receberam o nonce e rodaram.
    await expect
      .poll(() => page.evaluate(() => Array.isArray((self as { __next_f?: unknown }).__next_f)))
      .toBe(true);
  }

  expect(violations).toEqual([]);
});

test("o nonce muda a cada requisição e não há violação de CSP ao navegar", async ({ page }) => {
  const violations: string[] = [];
  page.on("console", (message) => {
    if (message.text().toLowerCase().includes("content security policy")) {
      violations.push(message.text());
    }
  });

  await loginAsAdmin(page);
  await page.goto("/admin/materias/nova");
  await page.getByLabel("Título").fill("Matéria para o teste de cabeçalhos");
  await page.getByLabel("Slug").fill("materia-teste-cabecalhos");
  await page.getByLabel("Resumo").fill("Resumo qualquer.");
  await page.getByLabel("Corpo (Markdown)").fill("Texto qualquer.");
  await page.getByRole("button", { name: "Salvar rascunho" }).click();
  await page.getByRole("button", { name: "Publicar" }).click();
  await expect(page.getByRole("button", { name: "Despublicar" })).toBeVisible();

  const first = await page.goto("/materias/materia-teste-cabecalhos");
  const firstNonce = /nonce-([^']+)/.exec(first!.headers()["content-security-policy"] ?? "")?.[1];

  const second = await page.goto("/historia");
  const secondNonce = /nonce-([^']+)/.exec(second!.headers()["content-security-policy"] ?? "")?.[1];

  expect(firstNonce).toBeDefined();
  expect(firstNonce).not.toBe(secondNonce);
  expect(violations).toEqual([]);
});
