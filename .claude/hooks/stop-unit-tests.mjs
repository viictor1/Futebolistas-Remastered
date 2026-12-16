// Stop: roda os testes unitários antes de encerrar. Se algum falhar, impede o encerramento
// e devolve a falha ao Claude. Com stop_hook_active, não roda de novo (evita loop infinito).
import { bin, emit, readStdinJson, run, tail } from "./lib.mjs";

const input = await readStdinJson();
if (input.stop_hook_active) process.exit(0);

// Só os testes afetados pelo que mudou desde o HEAD (Vitest resolve o grafo de módulos).
// A suíte completa já roda no CI antes do merge; aqui o objetivo é não deixar o ciclo atual
// quebrado, não repetir o que o CI já garante.
// Reporter "dot": a saída traz só as falhas, sem a lista de todos os testes que passaram.
const tests = run(bin("vitest"), [
  "run",
  "--changed",
  "HEAD",
  "--project",
  "unit",
  "--project",
  "components",
  "--reporter=dot",
]);
if (!tests.ok) {
  emit({
    decision: "block",
    reason: `Os testes unitários estão falhando. Corrija antes de encerrar:\n${tail(tests.output, 2000)}`,
  });
}
