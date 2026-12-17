import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

vi.mock("next/font/google", () => ({
  Newsreader: () => ({ className: "newsreader", variable: "--font-newsreader" }),
  Inter: () => ({ className: "inter", variable: "--font-inter" }),
}));

vi.mock("next/navigation", () => ({
  usePathname: () => "/historia",
}));

const { SiteShell } = await import("./site-shell");

describe("SiteShell", () => {
  it("tem os links de navegação e marca a página atual com aria-current", () => {
    render(<SiteShell>conteúdo</SiteShell>);

    const materias = screen.getByRole("link", { name: "Matérias" });
    const historia = screen.getByRole("link", { name: "História" });

    expect(materias).toHaveAttribute("href", "/");
    expect(historia).toHaveAttribute("href", "/historia");
    expect(historia).toHaveAttribute("aria-current", "page");
    expect(materias).not.toHaveAttribute("aria-current");
  });
});
