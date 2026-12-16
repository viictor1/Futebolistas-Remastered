import { afterAll, beforeEach } from "vitest";

import { TEST_DATABASE_URL } from "../support/test-db";

process.env.DATABASE_URL = TEST_DATABASE_URL;
process.env.APP_URL = "http://localhost:3000";
process.env.STORAGE_DRIVER = "local";
process.env.UPLOAD_DIR = ".data/test-uploads";

const { resetDatabase, closeDb } = await import("../support/db");

beforeEach(async () => {
  await resetDatabase();
});

afterAll(async () => {
  await closeDb();
});
