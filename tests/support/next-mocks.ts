import { expect } from "vitest";

/** `redirect()` do Next lança um erro com o destino no `digest`. */
export async function expectRedirect(promise: Promise<unknown>, path: string) {
  const error = await promise.then(
    () => null,
    (e: unknown) => e,
  );
  expect(error, `esperava redirect para ${path}`).not.toBeNull();
  const digest = String((error as { digest?: string }).digest ?? "");
  expect(digest).toMatch(/^NEXT_REDIRECT/);
  expect(digest.split(";")).toContain(path);
}
