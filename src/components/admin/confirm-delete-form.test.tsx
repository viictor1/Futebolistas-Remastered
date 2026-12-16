import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { ConfirmDeleteForm } from "./confirm-delete-form";

describe("ConfirmDeleteForm", () => {
  it("só mostra o botão de exclusão definitiva depois do primeiro clique", async () => {
    const user = userEvent.setup();
    render(<ConfirmDeleteForm action={vi.fn()} id="123" itemLabel="esta seção" />);

    expect(screen.queryByRole("button", { name: "Sim, excluir" })).not.toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Excluir" }));

    expect(screen.getByText(/Excluir esta seção\? Esta ação não pode ser desfeita\./)).toBeInTheDocument();
    const confirm = screen.getByRole("button", { name: "Sim, excluir" });
    const form = confirm.closest("form")!;
    expect(new FormData(form).get("confirmacao")).toBe("excluir");
    expect(new FormData(form).get("id")).toBe("123");

    await user.click(screen.getByRole("button", { name: "Cancelar" }));
    expect(screen.queryByRole("button", { name: "Sim, excluir" })).not.toBeInTheDocument();
  });
});
