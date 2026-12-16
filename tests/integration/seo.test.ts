import { describe, expect, it } from "vitest";

import robots from "@/app/robots";
import sitemap from "@/app/sitemap";

import { createArticle, createUser } from "../support/factories";

const BASE = "http://localhost:3000";

describe("sitemap.xml", () => {
  it("lista home, história e só as matérias publicadas", async () => {
    const author = await createUser();
    const base = { authorId: author.id };
    await createArticle({ ...base, slug: "publicada", status: "publicada" });
    await createArticle({ ...base, slug: "rascunho" });
    await createArticle({ ...base, slug: "agendada", status: "publicada", publishedAt: new Date(Date.now() + 3_600_000) });

    const urls = (await sitemap()).map((entry) => entry.url);
    expect(urls).toEqual([BASE, `${BASE}/historia`, `${BASE}/materias/publicada`]);
  });
});

describe("robots.txt", () => {
  it("libera o site, bloqueia o painel e a API e aponta o sitemap", () => {
    expect(robots()).toEqual({
      rules: { userAgent: "*", allow: "/", disallow: ["/admin", "/api/"] },
      sitemap: `${BASE}/sitemap.xml`,
    });
  });
});
