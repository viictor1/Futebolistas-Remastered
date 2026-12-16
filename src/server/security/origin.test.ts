import { describe, expect, it } from "vitest";

import { isSameOrigin } from "./origin";

const APP = "https://futebolistas.com.br";

describe("isSameOrigin", () => {
  it("aceita só o Origin exato do site", () => {
    expect(isSameOrigin(new Headers({ origin: APP }), APP)).toBe(true);
    expect(isSameOrigin(new Headers({ origin: "https://futebolistas.com.br:443" }), APP)).toBe(true);
  });

  it("recusa Origin ausente, nulo, de outro site ou de subdomínio", () => {
    expect(isSameOrigin(new Headers(), APP)).toBe(false);
    expect(isSameOrigin(new Headers({ origin: "null" }), APP)).toBe(false);
    expect(isSameOrigin(new Headers({ origin: "https://evil.example" }), APP)).toBe(false);
    expect(isSameOrigin(new Headers({ origin: "https://futebolistas.com.br.evil.example" }), APP)).toBe(false);
    expect(isSameOrigin(new Headers({ origin: "https://www.futebolistas.com.br" }), APP)).toBe(false);
    expect(isSameOrigin(new Headers({ origin: "http://futebolistas.com.br" }), APP)).toBe(false);
  });
});
