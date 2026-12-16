import { describe, expect, it } from "vitest";

import { isAllowedCoverUrl } from "./cover-url";

const NAME = "0123456789abcdef0123456789abcdef";

describe("isAllowedCoverUrl", () => {
  it("aceita só arquivos gerados pelo nosso upload no driver local", () => {
    expect(isAllowedCoverUrl(`/uploads/${NAME}.jpg`, "local")).toBe(true);
    expect(isAllowedCoverUrl(`/uploads/${NAME}.webp`, "local")).toBe(true);
    expect(isAllowedCoverUrl(`/uploads/${NAME}.svg`, "local")).toBe(false);
    expect(isAllowedCoverUrl(`/uploads/../segredo.jpg`, "local")).toBe(false);
    expect(isAllowedCoverUrl(`https://x.public.blob.vercel-storage.com/capas/${NAME}.jpg`, "local")).toBe(false);
  });

  it("aceita só URLs https do Vercel Blob na pasta de capas no driver blob", () => {
    expect(isAllowedCoverUrl(`https://abc123.public.blob.vercel-storage.com/capas/${NAME}.png`, "blob")).toBe(true);
    for (const bad of [
      `http://abc123.public.blob.vercel-storage.com/capas/${NAME}.png`,
      `https://evil.example/capas/${NAME}.png`,
      `https://abc123.public.blob.vercel-storage.com.evil.example/capas/${NAME}.png`,
      `https://abc123.public.blob.vercel-storage.com/outra/${NAME}.png`,
      `https://abc123.public.blob.vercel-storage.com/capas/${NAME}.png?x=1`,
      `https://user:pass@abc123.public.blob.vercel-storage.com/capas/${NAME}.png`,
      `javascript:alert(1)`,
      `/uploads/${NAME}.jpg`,
    ]) {
      expect(isAllowedCoverUrl(bad, "blob"), bad).toBe(false);
    }
  });
});
