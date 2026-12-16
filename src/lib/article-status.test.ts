import { describe, expect, it } from "vitest";

import { articleDisplayStatus } from "./article-status";

const now = new Date("2026-12-16T12:00:00Z");

describe("articleDisplayStatus", () => {
  it("distingue rascunho, publicada e agendada", () => {
    expect(articleDisplayStatus("rascunho", null, now)).toEqual({ kind: "rascunho", label: "Rascunho" });
    expect(articleDisplayStatus("rascunho", new Date("2027-01-01T00:00:00Z"), now).kind).toBe("rascunho");
    expect(articleDisplayStatus("publicada", new Date("2026-12-16T11:59:00Z"), now)).toEqual({
      kind: "publicada",
      label: "Publicada",
    });
    expect(articleDisplayStatus("publicada", new Date("2026-12-16T12:01:00Z"), now)).toEqual({
      kind: "agendada",
      label: "Agendada",
    });
  });
});
