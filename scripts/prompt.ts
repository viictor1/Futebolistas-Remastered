import { createInterface } from "node:readline";
import { createInterface as createPromiseInterface } from "node:readline/promises";

export type Prompter = {
  ask(question: string): Promise<string>;
  askHidden(question: string): Promise<string>;
  close(): void;
};

/**
 * Perguntas no terminal. Senhas não aparecem na tela. Quando o stdin não é um terminal
 * (respostas vindas de um pipe, como nos testes), lê uma resposta por linha.
 */
export function createPrompter(): Prompter {
  if (!process.stdin.isTTY) {
    const rl = createInterface({ input: process.stdin, terminal: false });
    const lines = rl[Symbol.asyncIterator]();
    const next = async (question: string) => {
      process.stdout.write(question);
      const { value, done } = await lines.next();
      process.stdout.write("\n");
      return done ? "" : String(value);
    };
    return { ask: next, askHidden: next, close: () => rl.close() };
  }

  const rl = createPromiseInterface({ input: process.stdin, output: process.stdout, terminal: true });
  let muted = false;
  // Truque documentado da comunidade: o readline escreve o eco por este método interno.
  const internal = rl as unknown as { _writeToOutput: (text: string) => void };
  internal._writeToOutput = (text) => {
    if (!muted) process.stdout.write(text);
  };

  return {
    ask: (question) => rl.question(question),
    async askHidden(question) {
      process.stdout.write(question);
      muted = true;
      try {
        return await rl.question("");
      } finally {
        muted = false;
        process.stdout.write("\n");
      }
    },
    close: () => rl.close(),
  };
}

export function printErrors(errors: Record<string, string[] | undefined>) {
  for (const messages of Object.values(errors)) {
    for (const message of messages ?? []) console.error(`- ${message}`);
  }
}
