import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";

import { CoverField } from "./cover-field";

const URL_ENVIADA = "/uploads/0123456789abcdef0123456789abcdef.jpg";

function hiddenValue(container: HTMLElement) {
  return (container.querySelector('input[name="coverUrl"]') as HTMLInputElement).value;
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("CoverField", () => {
  it("envia a imagem e guarda a URL devolvida no campo oculto", async () => {
    const fetchMock = vi.fn(async () => Response.json({ url: URL_ENVIADA }, { status: 201 }));
    vi.stubGlobal("fetch", fetchMock);
    const user = userEvent.setup();
    const { container } = render(<CoverField initialUrl="" />);

    await user.upload(screen.getByLabelText("Imagem de capa"), new File(["x"], "foto.jpg", { type: "image/jpeg" }));

    expect(await screen.findByRole("img", { name: "Capa atual" })).toHaveAttribute("src", URL_ENVIADA);
    expect(hiddenValue(container)).toBe(URL_ENVIADA);
    expect(fetchMock).toHaveBeenCalledWith("/api/admin/uploads", expect.objectContaining({ method: "POST" }));
  });

  it("recusa no navegador arquivo acima de 5 MB, sem enviar", async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    const user = userEvent.setup();
    render(<CoverField initialUrl="" />);
    const big = new File([new Uint8Array(5 * 1024 * 1024 + 1)], "grande.jpg", { type: "image/jpeg" });

    await user.upload(screen.getByLabelText("Imagem de capa"), big);

    expect(await screen.findByText("A imagem pode ter no máximo 5 MB.")).toBeInTheDocument();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("mostra o erro devolvido pelo servidor e mantém a capa anterior", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => Response.json({ error: "A extensão do arquivo não corresponde ao conteúdo." }, { status: 400 })));
    const user = userEvent.setup();
    const { container } = render(<CoverField initialUrl={URL_ENVIADA} />);

    await user.upload(screen.getByLabelText("Imagem de capa"), new File(["x"], "foto.jpg", { type: "image/jpeg" }));

    expect(await screen.findByText("A extensão do arquivo não corresponde ao conteúdo.")).toBeInTheDocument();
    expect(hiddenValue(container)).toBe(URL_ENVIADA);
  });

  it("permite remover a capa", async () => {
    const user = userEvent.setup();
    const { container } = render(<CoverField initialUrl={URL_ENVIADA} />);
    await user.click(screen.getByRole("button", { name: "Remover capa" }));
    expect(hiddenValue(container)).toBe("");
    expect(screen.queryByRole("img", { name: "Capa atual" })).not.toBeInTheDocument();
  });
});
