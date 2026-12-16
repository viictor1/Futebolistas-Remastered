import { expect, test } from "@playwright/test";

import { generateSessionToken } from "@/server/auth/token";

import { ADMIN, loginAsAdmin } from "./fixtures";

test("o painel exige login", async ({ page }) => {
  await page.goto("/admin");
  await expect(page).toHaveURL(/\/admin\/login$/);
  await expect(page.getByRole("heading", { name: "Entrar no painel" })).toBeVisible();
});

test("senha errada mostra mensagem genérica", async ({ page }) => {
  await page.goto("/admin/login");
  await page.getByLabel("E-mail").fill(ADMIN.email);
  await page.getByLabel("Senha").fill("senha-errada-qualquer");
  await page.getByRole("button", { name: "Entrar" }).click();
  // O Next também renderiza um role="alert" (anunciador de rotas), por isso o filtro.
  await expect(
    page.getByRole("alert").filter({ hasText: "E-mail ou senha incorretos." }),
  ).toBeVisible();
  await expect(page).toHaveURL(/\/admin\/login$/);
});

test("cookie com token bem formado mas forjado não dá acesso ao painel", async ({ page, context }) => {
  await context.addCookies([
    {
      name: "__Host-sessao",
      value: generateSessionToken(),
      domain: "localhost",
      path: "/",
      httpOnly: true,
      secure: true,
      sameSite: "Lax",
    },
  ]);

  await page.goto("/admin");
  await expect(page).toHaveURL(/\/admin\/login$/);
});

test("login grava cookie seguro e logout encerra a sessão", async ({ page, context }) => {
  await loginAsAdmin(page);
  await expect(page.getByRole("button", { name: "Sair" })).toBeVisible();

  const cookie = (await context.cookies()).find((c) => c.name === "__Host-sessao");
  expect(cookie).toMatchObject({ httpOnly: true, secure: true, sameSite: "Lax", path: "/" });

  await page.getByRole("button", { name: "Sair" }).click();
  await expect(page).toHaveURL(/\/admin\/login$/);

  // Reaproveitar o token antigo não funciona: a sessão foi apagada no banco.
  await context.addCookies([{ ...cookie!, value: cookie!.value }]);
  await page.goto("/admin");
  await expect(page).toHaveURL(/\/admin\/login$/);
});
