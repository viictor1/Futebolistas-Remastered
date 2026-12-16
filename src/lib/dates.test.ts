import { describe, expect, it } from "vitest";

import { formatDateTimeLocal, formatPublicDate, parseDateTimeLocal } from "./dates";

describe("datas no fuso de São Paulo", () => {
  it("interpreta o valor do campo datetime-local como horário de Brasília", () => {
    expect(parseDateTimeLocal("2026-12-16T10:30")?.toISOString()).toBe("2026-12-16T13:30:00.000Z");
  });

  it("recusa formatos inválidos e datas impossíveis", () => {
    for (const bad of ["", "2026-12-16", "16/12/2026 10:30", "2026-02-30T10:00", "2026-12-16T25:00", "x"]) {
      expect(parseDateTimeLocal(bad), bad).toBeNull();
    }
  });

  it("formata de volta para o campo do formulário", () => {
    expect(formatDateTimeLocal(new Date("2026-12-16T13:30:00Z"))).toBe("2026-12-16T10:30");
  });

  it("formata a data pública em português", () => {
    expect(formatPublicDate(new Date("2026-12-16T13:30:00Z"))).toBe("16 de dezembro de 2026");
    // 01:00 UTC ainda é dia 15 em Brasília.
    expect(formatPublicDate(new Date("2026-12-16T01:00:00Z"))).toBe("15 de dezembro de 2026");
  });
});
