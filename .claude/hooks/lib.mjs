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
    env: { ...process.env, FORCE_COLOR: "0", CI: "1" },
    maxBuffer: 20 * 1024 * 1024,
  });
  if (result.error) return { ok: false, output: `Não consegui executar ${command}: ${result.error.message}` };
  return {
    ok: result.status === 0,
    output: `${result.stdout ?? ""}${result.stderr ?? ""}`.trim(),
  };
}

export function bin(name) {
  return path.join(projectDir, "node_modules", ".bin", name);
}

/** Mantém só o fim da saída, onde costuma estar o resumo do erro. */
export function tail(text, maxChars = 6000) {
  return text.length > maxChars ? `[...]\n${text.slice(-maxChars)}` : text;
}

export function emit(json) {
  process.stdout.write(JSON.stringify(json));
}
