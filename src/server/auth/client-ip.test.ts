import { describe, expect, it } from "vitest";

import { clientIpFromHeaders } from "./client-ip";

describe("clientIpFromHeaders", () => {
  it("prefere x-real-ip", () => {
    const headers = new Headers({ "x-real-ip": "203.0.113.7", "x-forwarded-for": "198.51.100.1" });
    expect(clientIpFromHeaders(headers)).toBe("203.0.113.7");
  });

  it("usa o primeiro endereço de x-forwarded-for", () => {
    const headers = new Headers({ "x-forwarded-for": "198.51.100.1, 10.0.0.1" });
    expect(clientIpFromHeaders(headers)).toBe("198.51.100.1");
  });

  it("aceita IPv6", () => {
    expect(clientIpFromHeaders(new Headers({ "x-real-ip": "2001:db8::1" }))).toBe("2001:db8::1");
  });

  it("descarta valores que não são IP", () => {
    expect(clientIpFromHeaders(new Headers({ "x-real-ip": "<script>" }))).toBe("desconhecido");
    expect(clientIpFromHeaders(new Headers())).toBe("desconhecido");
  });
});
