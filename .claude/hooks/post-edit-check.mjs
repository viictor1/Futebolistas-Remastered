// PostToolUse (Write|Edit): roda ESLint no arquivo .ts/.tsx alterado e o typecheck incremental.
// Se algo falhar, devolve o erro ao Claude com decision "block" para ele corrigir.
import path from "node:path";

import { bin, emit, projectDir, readStdinJson, run, tail } from "./lib.mjs";

const input = await readStdinJson();
const filePath = input.tool_input?.file_path ?? input.tool_response?.filePath;

if (!filePath || !/\.(ts|tsx)$/.test(filePath)) process.exit(0);

const absolute = path.resolve(projectDir, filePath);
const relative = path.relative(projectDir, absolute);
if (relative.startsWith("..") || relative.split(path.sep).includes("node_modules")) process.exit(0);

const problems = [];

const lint = run(bin("eslint"), ["--max-warnings=0", "--no-warn-ignored", absolute]);
if (!lint.ok) problems.push(`ESLint falhou em ${relative}:\n${tail(lint.output)}`);

// Rotas novas precisam dos tipos gerados pelo Next (LayoutProps, PageProps).
if (relative.startsWith(path.join("src", "app"))) run(bin("next"), ["typegen"]);
const types = run(bin("tsc"), ["--noEmit", "--incremental", "--pretty", "false"]);
if (!types.ok) problems.push(`Typecheck falhou:\n${tail(types.output)}`);

if (problems.length > 0) {
  emit({ decision: "block", reason: problems.join("\n\n") });
}
