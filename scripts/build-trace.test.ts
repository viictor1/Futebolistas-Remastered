import { describe, expect, it } from "vitest";

import { findTraceLeaks } from "./build-trace";

describe("findTraceLeaks", () => {
  it("aceita dependências e arquivos do próprio build", () => {
    const traces = [
      {
        path: ".next/server/app/page.js.nft.json",
        files: ["../../../node_modules/next/dist/server/next.js", "../../chunks/ssr/abc.js", "./page.js"],
      },
    ];
    expect(findTraceLeaks(traces)).toEqual([]);
  });

  it("aponta arquivos de fora de node_modules e .next, com o caminho a partir da raiz", () => {
    const traces = [
      {
        path: ".next/server/app/uploads/[file]/route.js.nft.json",
        files: ["../../../../../.env", "../../../../../.git/config", "../../../../../src/app/page.tsx", "./route.js"],
      },
      { path: ".next/server/app/page.js.nft.json", files: ["./page.js"] },
    ];
    expect(findTraceLeaks(traces)).toEqual([
      { trace: ".next/server/app/uploads/[file]/route.js.nft.json", files: [".env", ".git/config", "src/app/page.tsx"] },
    ]);
  });

  it("não se engana com nomes parecidos com as pastas permitidas", () => {
    const traces = [{ path: ".next/server/x.js.nft.json", files: ["../../node_modules_falso/a.js", "../../.next-copia/b.js"] }];
    expect(findTraceLeaks(traces)[0]?.files).toEqual(["node_modules_falso/a.js", ".next-copia/b.js"]);
  });
});
