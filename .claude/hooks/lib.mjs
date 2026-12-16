// Utilitários compartilhados pelos hooks do Claude Code deste projeto.
import { spawnSync } from "node:child_process";
import path from "node:path";

export const projectDir = process.env.CLAUDE_PROJECT_DIR ?? process.cwd();

export async function readStdinJson() {
  let raw = "";
  for await (const chunk of process.stdin) raw += chunk;
  try {
    return JSON.parse(raw || "{}");
  } catch {
    return {};
  }
}

export function run(command, args) {
  const result = spawnSync(command, args, {
    cwd: projectDir,
    encoding: "utf8",
    // FORCE_COLOR com qualquer valor liga as cores no Vitest; NO_COLOR desliga em todos.
    env: { ...withoutForceColor(process.env), NO_COLOR: "1", CI: "1" },
    maxBuffer: 20 * 1024 * 1024,
  });
  if (result.error) return { ok: false, output: `Não consegui executar ${command}: ${result.error.message}` };
  return {
    ok: result.status === 0,
    output: stripAnsi(`${result.stdout ?? ""}${result.stderr ?? ""}`).trim(),
  };
}

function withoutForceColor(env) {
  const { FORCE_COLOR: _ignored, ...rest } = env;
  return rest;
}

/** Códigos de cor viram `\u001b[..m` no JSON e quase dobram o tamanho da saída. */
function stripAnsi(text) {
  // eslint-disable-next-line no-control-regex
  return text.replace(/\u001b\[[0-9;]*m/g, "");
}

export function bin(name) {
  return path.join(projectDir, "node_modules", ".bin", name);
}

/** Mantém só o fim da saída, onde costuma estar o resumo do erro. */
export function tail(text, maxChars = 1500) {
  return text.length > maxChars ? `[...]\n${text.slice(-maxChars)}` : text;
}

export function emit(json) {
  process.stdout.write(JSON.stringify(json));
}
