import { createInterface } from "node:readline";
import { createInterface as createPromiseInterface } from "node:readline/promises";

export type Prompter = {
  ask(question: string): Promise<string>;
  askHidden(question: string): Promise<string>;
  close(): void;
};

type Input = NodeJS.ReadableStream & { isTTY?: boolean; setRawMode?: (mode: boolean) => unknown };
type Output = NodeJS.WritableStream;

const ENTER = new Set(["\r", "\n"]);
const BACKSPACE = new Set(["\u007f", "\b"]);
const CTRL_C = "\u0003";
const ESC = "\u001b";

/**
 * Perguntas no terminal. Senhas não aparecem na tela. Quando o stdin não é um terminal
 * (respostas vindas de um pipe, como nos testes), lê uma resposta por linha.
 */
export function createPrompter(
  io: { input: Input; output: Output } = { input: process.stdin, output: process.stdout },
): Prompter {
  const { input, output } = io;

  if (!input.isTTY || !input.setRawMode) {
    const rl = createInterface({ input, terminal: false });
    const lines = rl[Symbol.asyncIterator]();
    const next = async (question: string) => {
      output.write(question);
      const { value, done } = await lines.next();
      output.write("\n");
      return done ? "" : String(value);
    };
    return { ask: next, askHidden: next, close: () => rl.close() };
  }
  const setRawMode = input.setRawMode.bind(input);

  return {
    async ask(question) {
      // Um readline por pergunta: assim nenhum fica escutando (e ecoando) durante a senha.
      const rl = createPromiseInterface({ input, output, terminal: true });
      try {
        return await rl.question(question);
      } finally {
        rl.close();
      }
    },

    // Lê a senha em modo raw, sem eco, sem depender de detalhes internos do readline.
    askHidden(question) {
      return new Promise((resolve, reject) => {
        let answer = "";
        const finish = (error?: Error) => {
          input.removeListener("data", onData);
          setRawMode(false);
          input.pause();
          output.write("\n");
          if (error) reject(error);
          else resolve(answer);
        };
        const onData = (chunk: Buffer | string) => {
          const text = String(chunk);
          if (text.startsWith(ESC)) return; // setas e outras teclas especiais
          for (const char of text) {
            if (ENTER.has(char)) return finish();
            if (char === CTRL_C) return finish(new Error("Cancelado."));
            if (BACKSPACE.has(char)) answer = answer.slice(0, -1);
            else if (char >= " ") answer += char;
          }
        };

        output.write(question);
        setRawMode(true);
        input.on("data", onData);
        input.resume();
      });
    },

    close() {},
  };
}

export function printErrors(errors: Record<string, string[] | undefined>) {
  for (const messages of Object.values(errors)) {
    for (const message of messages ?? []) console.error(`- ${message}`);
  }
}
