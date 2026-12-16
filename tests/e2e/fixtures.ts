import { expect, type Page } from "@playwright/test";

export const ADMIN = {
  name: "Ana Julia",
  email: "ana@futebolistas.com.br",
  password: "senha-forte-da-redatora-e2e",
};

export async function loginAsAdmin(page: Page) {
  await page.goto("/admin/login");
  await page.getByLabel("E-mail").fill(ADMIN.email);
  await page.getByLabel("Senha").fill(ADMIN.password);
  await page.getByRole("button", { name: "Entrar" }).click();
  await expect(page).toHaveURL(/\/admin$/);
}
