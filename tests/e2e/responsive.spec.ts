import { expect, test } from "@playwright/test";

test.use({ viewport: { width: 360, height: 800 } });

test("home não tem rolagem horizontal no celular", async ({ page }) => {
  await page.goto("/");
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
  expect(overflow).toBeLessThanOrEqual(0);
});

test("história não tem rolagem horizontal no celular", async ({ page }) => {
  await page.goto("/historia");
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
  expect(overflow).toBeLessThanOrEqual(0);
});

test("home força o tema claro, independente do modo escuro do navegador", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator('meta[name="color-scheme"]')).toHaveAttribute("content", "only light");
});
