import { expect, test } from "@playwright/test";

const LEAK_PATTERNS = [/\/src\//, /node_modules/, / at /, /postgres/i, /drizzle/i, /stack/i];

const PAYLOADS = [
  "' OR 1=1--",
  "../../etc/passwd",
  "%00",
  "<script>alert(1)</script>",
  "a".repeat(5000),
  "maté-unicode-🙂-漢字",
];

for (const payload of PAYLOADS) {
  test(`/materias/${payload.slice(0, 20)}... dá 404 sem vazar detalhe interno`, async ({ request }) => {
    const response = await request.get(`/materias/${encodeURIComponent(payload)}`);
    expect(response.status()).toBe(404);

    const body = await response.text();
    for (const pattern of LEAK_PATTERNS) {
      expect(body).not.toMatch(pattern);
    }
  });

  test(`/uploads/${payload.slice(0, 20)}... dá 404 sem vazar detalhe interno`, async ({ request }) => {
    const response = await request.get(`/uploads/${encodeURIComponent(payload)}`);
    expect(response.status()).toBe(404);

    const body = await response.text();
    for (const pattern of LEAK_PATTERNS) {
      expect(body).not.toMatch(pattern);
    }
  });
}
