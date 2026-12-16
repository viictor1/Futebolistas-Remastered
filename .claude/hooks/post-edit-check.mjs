// PostToolUse (Write|Edit): roda ESLint no arquivo .ts/.tsx alterado e o typecheck incremental.
// Se algo falhar, devolve o erro ao Claude com decision "block" para ele corrigir.
import path from "node:path";

import { bin, emit, projectDir, readStdinJson, run, tail } from "./lib.mjs";

const MAX_TYPE_ERRORS = 10;

const input = await readStdinJson();
const filePath = input.tool_input?.file_path ?? input.tool_response?.filePath;

if (!filePath || !/\.(ts|tsx)$/.test(filePath)) process.exit(0);

const absolute = path.resolve(projectDir, filePath);
const relative = path.relative(projectDir, absolute);
if (relative.startsWith("..") || relative.split(path.sep).includes("node_modules")) process.exit(0);

const problems = [];

const lint = run(bin("eslint"), ["--max-warnings=0", "--no-warn-ignored", absolute]);
if (!lint.ok) problems.push(`ESLint falhou em ${relative}:\n${tail(lint.output)}`);

// Arquivo de teste: no TDD ele nasce importando código que ainda não existe, então o typecheck
// falharia de propósito. Ele roda de novo na próxima edição de código (e no CI).
const isTest = /\.test\.tsx?$/.test(relative);
if (!isTest) {
  // Rotas novas precisam dos tipos gerados pelo Next (LayoutProps, PageProps).
  if (relative.startsWith(path.join("src", "app"))) run(bin("next"), ["typegen"]);
  const types = run(bin("tsc"), ["--noEmit", "--incremental", "--pretty", "false"]);
  if (!types.ok) problems.push(`Typecheck falhou:\n${firstTypeErrors(types.output)}`);
}

if (problems.length > 0) {
  emit({ decision: "block", reason: problems.join("\n\n") });
}

/** Só os primeiros erros do tsc, para não encher o contexto. */
function firstTypeErrors(output) {
  const errors = output.split("\n").filter((line) => line.includes("error TS"));
  if (errors.length === 0) return tail(output, 1500);
  const extra = errors.length - MAX_TYPE_ERRORS;
  const shown = errors.slice(0, MAX_TYPE_ERRORS).join("\n");
  return extra > 0 ? `${shown}\n(e mais ${extra} erro(s))` : shown;
}
