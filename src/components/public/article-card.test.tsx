import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { ArticleCard, ArticleList } from "./article-card";

const article = {
  title: "Título da matéria",
  slug: "titulo-da-materia",
  summary: "Resumo",
  coverUrl: "https://exemplo.com/capa.jpg",
  publishedAt: new Date("2026-01-01"),
};

describe("ArticleCard", () => {
  it("tem um link para a matéria com o título, e a capa preenche o espaço", () => {
    const { container } = render(<ArticleCard article={article} />);

    const link = screen.getByRole("link", { name: article.title });
    expect(link).toHaveAttribute("href", "/materias/titulo-da-materia");

    const img = container.querySelector("img");
    expect(img?.className).toMatch(/(^|\s)object-cover(\s|$)/);
  });

  it("mostra um bloco tipográfico no lugar da capa quando não há imagem", () => {
    const { container } = render(<ArticleCard article={{ ...article, coverUrl: null }} />);

    expect(container.querySelector("img")).toBeNull();
  });
});

describe("ArticleList", () => {
  const second = { ...article, slug: "segunda", title: "Segunda matéria" };
  const third = { ...article, slug: "terceira", title: "Terceira matéria" };

  it("mostra a primeira matéria em destaque e as demais na grade", () => {
    render(<ArticleList articles={[article, second, third]} />);

    const headings = screen.getAllByRole("heading", { level: 2 });
    expect(headings[0]).toHaveTextContent(article.title);
    expect(screen.getByRole("link", { name: second.title })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: third.title })).toBeInTheDocument();
  });

  it("mostra uma mensagem quando não há matérias", () => {
    render(<ArticleList articles={[]} />);

    expect(screen.getByText("Nenhuma matéria publicada por aqui ainda.")).toBeInTheDocument();
  });
});
