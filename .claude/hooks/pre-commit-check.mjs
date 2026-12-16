// PreToolUse (Bash): antes de um `git commit`, roda ESLint nos .ts/.tsx alterados e o typecheck.
// Se algo falhar, nega o comando e devolve o erro ao Claude para ele corrigir antes de commitar.
// Roda só no commit (e não a cada edição) porque no TDD o código fica quebrado de propósito
// entre um passo e outro, e cada falha esperada gastava contexto à toa.
import path from "node:path";

import { bin, emit, readStdinJson, run, tail } from "./lib.mjs";

const MAX_TYPE_ERRORS = 10;

const input = await readStdinJson();
const command = input.tool_name === "Bash" ? (input.tool_input?.command ?? "") : "";
if (!/\bgit\b[^|;&]*\bcommit\b/.test(command)) process.exit(0);

const problems = [];

// Arquivos alterados em relação ao HEAD mais os novos. Não dá para usar só o que já está no
// stage, porque o comando costuma ser `git add ... && git commit` e o add ainda não rodou.
const changed = [
  ...run("git", ["diff", "HEAD", "--name-only", "--diff-filter=ACMR"]).output.split("\n"),
  ...run("git", ["ls-files", "--others", "--exclude-standard"]).output.split("\n"),
].filter((file) => /\.(ts|tsx)$/.test(file) && !file.split("/").includes("node_modules"));

if (changed.length > 0) {
  const lint = run(bin("eslint"), ["--max-warnings=0", "--no-warn-ignored", ...changed]);
  if (!lint.ok) problems.push(`ESLint falhou:\n${tail(lint.output)}`);
}

// Rotas novas precisam dos tipos gerados pelo Next (LayoutProps, PageProps).
if (changed.some((file) => file.startsWith(path.posix.join("src", "app")))) run(bin("next"), ["typegen"]);
const types = run(bin("tsc"), ["--noEmit", "--incremental", "--pretty", "false"]);
if (!types.ok) problems.push(`Typecheck falhou:\n${firstTypeErrors(types.output)}`);

if (problems.length > 0) {
  emit({
    hookSpecificOutput: {
      hookEventName: "PreToolUse",
      permissionDecision: "deny",
      permissionDecisionReason: `Commit bloqueado. Corrija antes de commitar:\n\n${problems.join("\n\n")}`,
    },
  });
}

/** Só os primeiros erros do tsc, para não encher o contexto. */
function firstTypeErrors(output) {
  const errors = output.split("\n").filter((line) => line.includes("error TS"));
  if (errors.length === 0) return tail(output);
  const extra = errors.length - MAX_TYPE_ERRORS;
  const shown = errors.slice(0, MAX_TYPE_ERRORS).join("\n");
  return extra > 0 ? `${shown}\n(e mais ${extra} erro(s))` : shown;
}
