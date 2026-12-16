// Autoteste dos hooks: `node .claude/hooks/test-hooks.mjs`.
// Fica num arquivo porque o próprio hook de segredos bloqueia comandos que citam esses arquivos.
import { spawnSync } from "node:child_process";
import { rmSync, writeFileSync } from "node:fs";
import path from "node:path";

const dir = import.meta.dirname;
const projectDir = path.resolve(dir, "../..");
const env = { ...process.env, CLAUDE_PROJECT_DIR: projectDir };
let failures = 0;

function runHook(script, input) {
  const result = spawnSync("node", [path.join(dir, script)], {
    input: JSON.stringify(input),
    encoding: "utf8",
    env,
    cwd: projectDir,
  });
  return { status: result.status, out: result.stdout };
}

function check(label, condition) {
  console.log(`${condition ? "ok  " : "FALHOU"} ${label}`);
  if (!condition) failures += 1;
}

// --- PreToolUse: segredos -------------------------------------------------------------
const DOT_ENV = ".env";
const guardCases = [
  ["Read", { file_path: path.join(projectDir, DOT_ENV) }, true],
  ["Read", { file_path: `${DOT_ENV}.local` }, true],
  ["Edit", { file_path: `${DOT_ENV}.production` }, true],
  ["Write", { file_path: "certs/server.pem" }, true],
  ["Read", { file_path: "certs/server.key" }, true],
  ["Bash", { command: "cat certs/server.pem" }, true],
  ["Read", { file_path: ".vercel/project.json" }, true],
  ["Grep", { pattern: "x", glob: `${DOT_ENV}*` }, true],
  ["Bash", { command: `cat ${DOT_ENV}` }, true],
  ["Bash", { command: `cp ${DOT_ENV}.example ${DOT_ENV}` }, true],
  ["Bash", { command: `grep DATABASE ${DOT_ENV}.local` }, true],
  ["Bash", { command: `cat ${DOT_ENV}*` }, true],
  ["Bash", { command: `tsx --env-file=${DOT_ENV} x.ts` }, true],
  ["Bash", { command: `cat "/x/y/${DOT_ENV}"` }, true],
  ["Read", { file_path: `${DOT_ENV}.example` }, false],
  ["Read", { file_path: "src/server/env.ts" }, false],
  ["Bash", { command: `cat ${DOT_ENV}.example` }, false],
  ["Bash", { command: "pnpm test:unit && git status" }, false],
  ["Bash", { command: "cat src/server/env.ts" }, false],
];
for (const [tool_name, tool_input, shouldDeny] of guardCases) {
  const { out } = runHook("guard-secrets.mjs", { tool_name, tool_input });
  const denied = out.includes('"permissionDecision":"deny"');
  check(`segredos: ${tool_name} ${JSON.stringify(tool_input)} -> ${shouldDeny ? "bloqueia" : "permite"}`, denied === shouldDeny);
}

// --- PreToolUse (git commit): ESLint + typecheck ---------------------------------------
const COMMIT = { tool_name: "Bash", tool_input: { command: 'git add -A && git commit -m "x"' } };
const blocked = (out) => out.includes('"permissionDecision":"deny"');
const probe = path.join(projectDir, "src", "__hook_probe__.ts");
try {
  writeFileSync(probe, "export function probe(): number {\n  const unused = 1;\n  return \"texto\";\n}\n");
  let result = runHook("pre-commit-check.mjs", COMMIT);
  check("pré-commit: arquivo com erro de lint e de tipo bloqueia o commit", blocked(result.out));
  check("pré-commit: cita o ESLint", result.out.includes("ESLint falhou"));
  check("pré-commit: cita o typecheck", result.out.includes("Typecheck falhou"));

  result = runHook("pre-commit-check.mjs", { tool_name: "Bash", tool_input: { command: "git status" } });
  check("pré-commit: ignora comandos que não são git commit", result.out === "");

  result = runHook("pre-commit-check.mjs", { tool_name: "Edit", tool_input: { file_path: probe } });
  check("pré-commit: não roda depois de editar arquivo", result.out === "");

  writeFileSync(probe, "export function probe(): number {\n  return 1;\n}\n");
  result = runHook("pre-commit-check.mjs", COMMIT);
  // O typecheck é do projeto inteiro: o arquivo correto não pode gerar erro de lint nem de tipo.
  check(
    "pré-commit: arquivo correto não gera erro próprio",
    !result.out.includes("ESLint falhou") && !result.out.includes("__hook_probe__"),
  );

  // Muitos erros de tipo: a saída devolvida fica curta (só os primeiros erros e a contagem).
  const manyErrors = Array.from({ length: 30 }, (_, i) => `export const e${i}: number = "x";`).join("\n");
  writeFileSync(probe, `${manyErrors}\n`);
  result = runHook("pre-commit-check.mjs", COMMIT);
  check("pré-commit: com muitos erros, devolve no máximo 10", (result.out.match(/error TS/g) ?? []).length <= 10);
  check("pré-commit: com muitos erros, informa quantos ficaram de fora", /mais \d+ erro/.test(result.out));
} finally {
  rmSync(probe, { force: true });
}

// --- Stop: testes unitários -----------------------------------------------------------
const failingTest = path.join(projectDir, "src", "__hook_probe__.test.ts");
try {
  let result = runHook("stop-unit-tests.mjs", { stop_hook_active: false });
  check("stop: com testes verdes, deixa encerrar", result.out === "");

  writeFileSync(
    failingTest,
    'import { expect, it } from "vitest";\n\nit("falha de propósito", () => {\n  expect(1).toBe(2);\n});\n',
  );
  result = runHook("stop-unit-tests.mjs", { stop_hook_active: false });
  check("stop: com teste vermelho, impede o encerramento", result.out.includes('"decision":"block"'));
  check("stop: devolve o nome do teste que falhou", result.out.includes("falha de propósito"));
  check("stop: a falha devolvida é curta", result.out.length <= 2500);

  result = runHook("stop-unit-tests.mjs", { stop_hook_active: true });
  check("stop: com stop_hook_active, não roda de novo (sem loop)", result.out === "");
} finally {
  rmSync(failingTest, { force: true });
}

console.log(failures === 0 ? "\nTodos os hooks se comportaram como esperado." : `\n${failures} verificação(ões) falharam.`);
process.exitCode = failures === 0 ? 0 : 1;
