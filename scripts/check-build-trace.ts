import { readdir, readFile } from "node:fs/promises";
import path from "node:path";

import { findTraceLeaks, type Trace } from "./build-trace";

const BUILD_DIR = ".next";
const SHOWN_PER_TRACE = 10;

async function readTraces(): Promise<Trace[]> {
  const entries = await readdir(BUILD_DIR, { recursive: true, withFileTypes: true });
  const files = entries
    .filter((entry) => entry.isFile() && entry.name.endsWith(".nft.json"))
    .map((entry) => path.posix.join(path.relative(".", entry.parentPath).split(path.sep).join("/"), entry.name));
  return Promise.all(
    files.map(async (file) => ({ path: file, files: (JSON.parse(await readFile(file, "utf8")) as { files: string[] }).files })),
  );
}

async function main() {
  const traces = await readTraces();
  if (traces.length === 0) {
    console.error(`Nenhum trace em ${BUILD_DIR}/. Rode pnpm build antes.`);
    process.exitCode = 1;
    return;
  }

  const leaks = findTraceLeaks(traces);
  if (leaks.length === 0) {
    console.log(`${traces.length} traces conferidos: nenhum arquivo fora de node_modules/ e .next/.`);
    return;
  }

  for (const leak of leaks) {
    console.error(`${leak.trace}: ${leak.files.length} arquivos fora de node_modules/ e .next/`);
    for (const file of leak.files.slice(0, SHOWN_PER_TRACE)) console.error(`  ${file}`);
    if (leak.files.length > SHOWN_PER_TRACE) console.error(`  ... e mais ${leak.files.length - SHOWN_PER_TRACE}`);
  }
  process.exitCode = 1;
}

main().catch((error: unknown) => {
  console.error("Falha ao conferir os traces do build:", error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
