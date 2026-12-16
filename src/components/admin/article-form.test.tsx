import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { ArticleForm } from "./article-form";

const sections = [{ id: "s1", name: "Política" }];

describe("ArticleForm", () => {
  it("pré-visualiza o corpo com o HTML devolvido pelo servidor", async () => {
    const user = userEvent.setup();
    const preview = vi.fn(async (_state: unknown, fd: FormData) => ({
      ok: true as const,
      html: `<p><strong>${String(fd.get("body"))}</strong></p>`,
    }));
    render(<ArticleForm action={vi.fn()} previewAction={preview} sections={sections} submitLabel="Salvar" />);

    await user.type(screen.getByLabelText("Corpo (Markdown)"), "Olá");
    await user.click(screen.getByRole("tab", { name: "Pré-visualizar" }));

    expect(await screen.findByText("Olá", { selector: "strong" })).toBeInTheDocument();
    expect(preview).toHaveBeenCalledOnce();

    await user.click(screen.getByRole("tab", { name: "Escrever" }));
    expect(screen.getByLabelText("Corpo (Markdown)")).toHaveValue("Olá");
  });

  it("mostra erro quando a pré-visualização falha", async () => {
    const user = userEvent.setup();
    const preview = vi.fn(async () => ({
      ok: false as const,
      code: "UNAUTHORIZED" as const,
      error: "Sua sessão expirou.",
    }));
    render(<ArticleForm action={vi.fn()} previewAction={preview} sections={sections} submitLabel="Salvar" />);
    await user.click(screen.getByRole("tab", { name: "Pré-visualizar" }));
    expect(await screen.findByText("Sua sessão expirou.")).toBeInTheDocument();
  });

  it("lista as seções e preenche os valores iniciais", () => {
    render(
      <ArticleForm
        action={vi.fn()}
        previewAction={vi.fn()}
        sections={sections}
        submitLabel="Salvar"
        initial={{
          id: "a1",
          title: "T",
          slug: "t",
          summary: "R",
          body: "C",
          sectionId: "s1",
          coverUrl: "",
          publishedAt: "2026-12-16T10:30",
        }}
      />,
    );
    expect(screen.getByLabelText("Título")).toHaveValue("T");
    expect(screen.getByLabelText("Seção")).toHaveValue("s1");
    expect(screen.getByLabelText(/Data de publicação/)).toHaveValue("2026-12-16T10:30");
  });
});
