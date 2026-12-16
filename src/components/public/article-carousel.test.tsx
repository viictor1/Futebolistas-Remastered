import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { ArticleCarousel } from "./article-carousel";

describe("ArticleCarousel", () => {
  it("deixa as duas setas metade para fora do trilho, sem cobrir os cards das pontas", () => {
    render(
      <ArticleCarousel>
        <div data-slide>Matéria</div>
      </ArticleCarousel>,
    );

    const previous = screen.getByRole("button", { name: "Matérias anteriores" });
    const next = screen.getByRole("button", { name: "Próximas matérias" });

    expect(previous.className).toMatch(/(^|\s)left-0(\s|$)/);
    expect(previous.className).toMatch(/(^|\s)-translate-x-1\/2(\s|$)/);
    expect(next.className).toMatch(/(^|\s)right-0(\s|$)/);
    expect(next.className).toMatch(/(^|\s)translate-x-1\/2(\s|$)/);
  });
});
