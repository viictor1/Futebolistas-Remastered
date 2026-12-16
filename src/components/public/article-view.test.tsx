import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { ArticleCard } from "./article-card";
import { ArticleView } from "./article-view";

const XSS_TITLE = '<img src=x onerror="alert(1)">Título';
const XSS_SUMMARY = "<script>alert(1)</script>Resumo";

const article = {
  title: XSS_TITLE,
  summary: XSS_SUMMARY,
  slug: "materia",
  coverUrl: "/uploads/0123456789abcdef0123456789abcdef.jpg",
  publishedAt: new Date("2026-12-16T13:30:00Z"),
  sectionName: "Política",
  sectionSlug: "politica",
  authorName: "Ana Julia",
};

describe("ArticleView", () => {
  it("mostra título, resumo, seção, data, autora, capa e corpo", () => {
    const { container } = render(<ArticleView article={article} bodyHtml="<p>Corpo <strong>forte</strong></p>" />);
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent(XSS_TITLE);
    expect(screen.getByText(XSS_SUMMARY)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Política" })).toHaveAttribute("href", "/secoes/politica");
    expect(container.querySelector("time")).toHaveAttribute("datetime", "2026-12-16T13:30:00.000Z");
    expect(screen.getByText("16 de dezembro de 2026")).toBeInTheDocument();
    expect(screen.getByText(/Ana Julia/)).toBeInTheDocument();
    expect(container.querySelector("figure img")).toHaveAttribute("src", article.coverUrl);
    expect(screen.getByText("forte", { selector: "strong" })).toBeInTheDocument();
  });

  it("escapa payloads de XSS no título e no resumo", () => {
    const { container } = render(<ArticleView article={article} bodyHtml="" />);
    expect(container.querySelector("script")).toBeNull();
    expect(container.querySelector("img[onerror]")).toBeNull();
    expect(container.innerHTML).toContain("&lt;img src=x onerror=");
    expect(container.innerHTML).toContain("&lt;script&gt;");
  });

  it("funciona sem capa", () => {
    const { container } = render(<ArticleView article={{ ...article, coverUrl: null }} bodyHtml="" />);
    expect(container.querySelector("figure")).toBeNull();
  });
});

describe("ArticleCard", () => {
  it("leva para a matéria e escapa o título", () => {
    const { container } = render(<ArticleCard article={article} />);
    expect(screen.getByRole("link", { name: XSS_TITLE })).toHaveAttribute("href", "/materias/materia");
    expect(container.querySelector("img[onerror]")).toBeNull();
  });
});
