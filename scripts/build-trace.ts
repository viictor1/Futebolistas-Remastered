import path from "node:path";

/** Um arquivo `.nft.json` do build: `path` a partir da raiz do projeto, `files` relativos a ele. */
export type Trace = { path: string; files: string[] };

export type TraceLeak = { trace: string; files: string[] };

const ALLOWED_DIRS = ["node_modules", ".next"];

/**
 * Lista os arquivos rastreados fora de `node_modules/` e `.next/`. Tudo o que o build rastreia vai
 * para o pacote da função na Vercel, então um trace com `.env`, `.git` ou o código-fonte é um
 * vazamento (ver DECISIONS.md).
 */
export function findTraceLeaks(traces: Trace[]): TraceLeak[] {
  const leaks: TraceLeak[] = [];
  for (const trace of traces) {
    const files = trace.files
      .map((file) => path.posix.join(path.posix.dirname(trace.path), file))
      .filter((file) => !ALLOWED_DIRS.includes(file.split("/")[0]!));
    if (files.length > 0) leaks.push({ trace: trace.path, files });
  }
  return leaks;
}
