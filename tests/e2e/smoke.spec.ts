import { expect, test } from "@playwright/test";

test("a home responde em português", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator("html")).toHaveAttribute("lang", "pt-BR");
  await expect(page.getByRole("link", { name: "Futebolistas" })).toBeVisible();
});
