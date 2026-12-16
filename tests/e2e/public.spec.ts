import { expect, test } from "@playwright/test";

import { loginAsAdmin } from "./fixtures";

const SLUG = "cbf-e-o-calendario";
const TITLE = "A CBF e o calendário do Brasileirão Feminino";

test("matéria só aparece para leitores depois de publicada", async ({ page, browser }) => {
  await loginAsAdmin(page);

  await page.goto("/admin/secoes/nova");
  await page.getByLabel("Nome").fill("Política");
  await page.getByLabel("Slug").fill("politica");
  await page.getByRole("button", { name: "Criar seção" }).click();
  await expect(page).toHaveURL(/\/admin\/secoes$/);

  await page.goto("/admin/materias/nova");
  await page.getByLabel("Título").fill(TITLE);
  await page.getByLabel("Slug").fill(SLUG);
  await page.getByLabel("Resumo").fill("Como a federação decide as datas da competição.");
  await page.getByLabel("Seção").selectOption({ label: "Política" });
  await page.getByLabel("Corpo (Markdown)").fill("Texto com **negrito**.\n\n<script>window.__xss = 1</script>");
  await page.getByRole("button", { name: "Salvar rascunho" }).click();
  await expect(page).toHaveURL(/\/admin\/materias\/[0-9a-f-]{36}$/);

  // Leitora sem sessão, em outro contexto do navegador.
  const reader = await (await browser.newContext()).newPage();

  const draft = await reader.goto(`/materias/${SLUG}`);
  expect(draft?.status()).toBe(404);
  await expect(reader.getByRole("heading", { name: "Página não encontrada" })).toBeVisible();

  await page.getByRole("button", { name: "Publicar" }).click();
  await expect(page.getByRole("button", { name: "Despublicar" })).toBeVisible();

  await reader.goto("/");
  await reader.getByRole("link", { name: TITLE }).click();
  await expect(reader).toHaveURL(new RegExp(`/materias/${SLUG}$`));
  await expect(reader.getByRole("heading", { level: 1 })).toHaveText(TITLE);
  await expect(reader.getByText("negrito", { exact: true })).toBeVisible();
  await expect(reader.locator(".article-body script")).toHaveCount(0);
  expect(await reader.evaluate(() => (window as { __xss?: number }).__xss)).toBeUndefined();
  await expect(reader).toHaveTitle(`${TITLE} | Futebolistas`);
  await expect(reader.locator('meta[property="og:url"]')).toHaveAttribute(
    "content",
    `http://localhost:3100/materias/${SLUG}`,
  );

  await reader.getByRole("navigation", { name: "Seções" }).getByRole("link", { name: "Política" }).click();
  await expect(reader).toHaveURL(/\/secoes\/politica$/);
  await expect(reader.getByRole("link", { name: TITLE })).toBeVisible();

  const sitemap = await reader.request.get("/sitemap.xml");
  expect(await sitemap.text()).toContain(`/materias/${SLUG}`);
});
