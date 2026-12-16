import { PassThrough } from "node:stream";

import { describe, expect, it } from "vitest";

import { createPrompter } from "./prompt";

/** Simula um terminal: entrada com modo raw e saída que guarda tudo o que foi escrito. */
function fakeTerminal() {
  const input = Object.assign(new PassThrough(), {
    isTTY: true,
    isRaw: false,
    setRawMode(mode: boolean) {
      input.isRaw = mode;
      return input;
    },
  });
  const output = Object.assign(new PassThrough(), { isTTY: true, columns: 80 });
  let written = "";
  output.on("data", (chunk) => (written += String(chunk)));
  return { input, output, written: () => written };
}

describe("createPrompter no terminal", () => {
  it("mostra a pergunta da senha e não ecoa o que foi digitado", async () => {
    const term = fakeTerminal();
    const prompt = createPrompter(term);

    const answer = prompt.askHidden("Senha: ");
    term.input.write("segredo-longo-123\r");

    await expect(answer).resolves.toBe("segredo-longo-123");
    expect(term.written()).toContain("Senha: ");
    expect(term.written()).not.toContain("segredo");
    expect(term.input.isRaw).toBe(false);
    prompt.close();
  });

  it("pergunta a senha depois de uma pergunta comum sem apagar nem ecoar", async () => {
    const term = fakeTerminal();
    const prompt = createPrompter(term);

    const email = prompt.ask("E-mail: ");
    term.input.write("ana@exemplo.com\r");
    await expect(email).resolves.toBe("ana@exemplo.com");

    const before = term.written().length;
    const password = prompt.askHidden("Senha: ");
    term.input.write("segredo-longo-123\r");

    await expect(password).resolves.toBe("segredo-longo-123");
    const after = term.written().slice(before);
    expect(after).toContain("Senha: ");
    expect(after).not.toContain("segredo");
    prompt.close();
  });

  it("aceita backspace na senha", async () => {
    const term = fakeTerminal();
    const prompt = createPrompter(term);

    const answer = prompt.askHidden("Senha: ");
    term.input.write("abcx\u007fd\r");

    await expect(answer).resolves.toBe("abcd");
    prompt.close();
  });

  it("cancela com Ctrl+C e devolve o terminal ao normal", async () => {
    const term = fakeTerminal();
    const prompt = createPrompter(term);

    const answer = prompt.askHidden("Senha: ");
    term.input.write("abc\u0003");

    await expect(answer).rejects.toThrow("Cancelado");
    expect(term.input.isRaw).toBe(false);
    prompt.close();
  });
});
