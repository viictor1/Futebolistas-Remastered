import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

vi.mock("next/font/google", () => ({
  Poppins: () => ({ className: "poppins", variable: "--font-poppins" }),
  Bebas_Neue: () => ({ className: "bebas-neue", variable: "--font-bebas-neue" }),
}));

const { SiteShell } = await import("./site-shell");

describe("SiteShell", () => {
  it("esconde o enfeite 'FUTEBOL FEMININO' no celular e mostra do sm para cima", () => {
    render(<SiteShell>conteúdo</SiteShell>);

    const enfeite = screen.getByText("FUTEBOL FEMININO").closest("div");

    expect(enfeite?.className).toMatch(/(^|\s)hidden(\s|$)/);
    expect(enfeite?.className).toMatch(/(^|\s)sm:flex(\s|$)/);
  });
});
