// Stop: roda os testes unitários antes de encerrar. Se algum falhar, impede o encerramento
// e devolve a falha ao Claude. Com stop_hook_active, não roda de novo (evita loop infinito).
import { bin, emit, readStdinJson, run, tail } from "./lib.mjs";

const input = await readStdinJson();
if (input.stop_hook_active) process.exit(0);

// Mesmo conjunto do `pnpm test:unit`, chamando o Vitest direto (sem depender do shim do pnpm).
// Reporter "dot": a saída traz só as falhas, sem a lista de todos os testes que passaram.
const tests = run(bin("vitest"), ["run", "--project", "unit", "--project", "components", "--reporter=dot"]);
if (!tests.ok) {
  emit({
    decision: "block",
    reason: `Os testes unitários estão falhando. Corrija antes de encerrar:\n${tail(tests.output, 2000)}`,
  });
}
