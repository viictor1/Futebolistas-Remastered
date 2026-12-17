import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { ArticleCard } from "./article-card";

describe("ArticleCard", () => {
  it("fica largo no celular e mais estreito a partir do sm, com a capa preenchendo a largura", () => {
    render(
      <ArticleCard
        article={{
          title: "Título da matéria",
          slug: "titulo-da-materia",
          summary: "Resumo",
          coverUrl: "https://exemplo.com/capa.jpg",
          publishedAt: new Date("2026-01-01"),
        }}
      />,
    );

    const article = screen.getByRole("article");
    expect(article.className).toMatch(/(^|\s)w-\[85%\](\s|$)/);
    expect(article.className).toMatch(/(^|\s)sm:w-64(\s|$)/);

    const img = article.querySelector("img");
    expect(img?.className).toMatch(/(^|\s)object-cover(\s|$)/);
  });
});
