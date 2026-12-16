import { defineConfig, devices } from "@playwright/test";

const PORT = 3100;
const baseURL = `http://localhost:${PORT}`;

/** Ambiente do servidor usado nos testes end-to-end: build de produção contra o banco e2e. */
export const e2eEnv = {
  DATABASE_URL:
    process.env.E2E_DATABASE_URL ??
    "postgres://futebolistas:futebolistas@localhost:5434/futebolistas_e2e",
  APP_URL: baseURL,
  ALLOW_INSECURE_LOCALHOST: "1",
  STORAGE_DRIVER: "local",
  UPLOAD_DIR: ".data/e2e-uploads",
};

export default defineConfig({
  testDir: "tests/e2e",
  fullyParallel: false,
  workers: 1,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  // No CI também gera o relatório HTML, que vira artefato quando algo falha.
  reporter: process.env.CI ? [["github"], ["html", { open: "never" }]] : "list",
  use: {
    baseURL,
    trace: "off",
    locale: "pt-BR",
    timezoneId: "America/Sao_Paulo",
  },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
  webServer: {
    // O banco é preparado aqui, e não num globalSetup, porque o Playwright sobe o webServer antes.
    command: `tsx tests/e2e/prepare-db.ts && pnpm build && pnpm start --port ${PORT}`,
    url: baseURL,
    timeout: 240_000,
    reuseExistingServer: false,
    env: e2eEnv,
  },
});
