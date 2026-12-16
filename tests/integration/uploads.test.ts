import { existsSync, readdirSync, rmSync } from "node:fs";
import path from "node:path";

import sharp from "sharp";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { POST } from "@/app/api/admin/uploads/route";
import { GET } from "@/app/uploads/[file]/route";
import { SESSION_COOKIE_NAME } from "@/server/auth/cookie-config";
import { createSession, invalidateSession, SESSION_TTL_MS } from "@/server/auth/session";

import { createUser } from "../support/factories";
import { cookieJar, resetNextRequest } from "../support/next-headers-mock";

vi.mock("next/headers", () => import("../support/next-headers-mock"));

const UPLOAD_DIR = path.join(process.cwd(), ".data/test-uploads");
const ORIGIN = "http://localhost:3000";

async function jpeg() {
  return sharp({ create: { width: 20, height: 20, channels: 3, background: "#c00" } })
    .withExif({ IFD0: { Artist: "Fotógrafa Secreta" } })
    .jpeg()
    .toBuffer();
}

function uploadRequest(file: Blob | string | null, name = "foto.jpg", headers: Record<string, string> = { origin: ORIGIN }) {
  const form = new FormData();
  if (file instanceof Blob) form.set("file", file, name);
  else if (typeof file === "string") form.set("file", file);
  return new Request(`${ORIGIN}/api/admin/uploads`, { method: "POST", body: form, headers });
}

async function login() {
  const user = await createUser();
  const session = await createSession(user.id);
  cookieJar.set(SESSION_COOKIE_NAME, session.token);
  return session;
}

const uploadedFiles = () => (existsSync(UPLOAD_DIR) ? readdirSync(UPLOAD_DIR) : []);

beforeEach(() => {
  resetNextRequest();
  process.env.UPLOAD_DIR = UPLOAD_DIR;
  rmSync(UPLOAD_DIR, { recursive: true, force: true });
});

afterEach(() => {
  rmSync(UPLOAD_DIR, { recursive: true, force: true });
});

describe("POST /api/admin/uploads", () => {
  it("salva a imagem reprocessada com nome aleatório e devolve a URL", async () => {
    await login();
    const response = await POST(uploadRequest(new Blob([await jpeg()]), "minha foto.JPG"));
    expect(response.status).toBe(201);
    expect(response.headers.get("cache-control")).toBe("no-store");
    const { url } = (await response.json()) as { url: string };
    expect(url).toMatch(/^\/uploads\/[0-9a-f]{32}\.jpg$/);
    expect(url).not.toContain("minha");

    const saved = await sharp(path.join(UPLOAD_DIR, path.basename(url))).metadata();
    expect(saved.format).toBe("jpeg");
    expect(saved.exif).toBeUndefined();
  });

  const unauthorizedStates = {
    "sem sessão": async () => {},
    "com sessão expirada": async () => {
      const user = await createUser({ email: "expirada@exemplo.com" });
      const { token } = await createSession(user.id, new Date(Date.now() - SESSION_TTL_MS - 60_000));
      cookieJar.set(SESSION_COOKIE_NAME, token);
    },
    "com sessão de logout": async () => {
      const { token } = await login();
      await invalidateSession(token);
    },
  };

  for (const [state, arrange] of Object.entries(unauthorizedStates)) {
    it(`devolve 401 ${state} e não grava nada`, async () => {
      await arrange();
      const response = await POST(uploadRequest(new Blob([await jpeg()])));
      expect(response.status).toBe(401);
      expect(uploadedFiles()).toEqual([]);
    });
  }

  it("devolve 403 sem Origin ou com Origin de outro site, mesmo com sessão", async () => {
    await login();
    const image = new Blob([await jpeg()]);
    expect((await POST(uploadRequest(image, "foto.jpg", {}))).status).toBe(403);
    expect((await POST(uploadRequest(image, "foto.jpg", { origin: "https://evil.example" }))).status).toBe(403);
    expect(uploadedFiles()).toEqual([]);
  });

  it("recusa SVG, HTML disfarçado, extensão trocada e arquivo grande com 400", async () => {
    await login();
    const png = await sharp({ create: { width: 5, height: 5, channels: 3, background: "#000" } }).png().toBuffer();
    const cases: Array<[Blob, string]> = [
      [new Blob(['<svg xmlns="http://www.w3.org/2000/svg"><script>alert(1)</script></svg>']), "x.svg"],
      [new Blob(["<html><script>alert(1)</script></html>"]), "foto.jpg"],
      [new Blob([png]), "foto.jpg"],
      [new Blob([new Uint8Array(5 * 1024 * 1024 + 1)]), "grande.jpg"],
    ];
    for (const [blob, name] of cases) {
      const response = await POST(uploadRequest(blob, name));
      expect(response.status, name).toBe(400);
      const body = (await response.json()) as { error: string };
      expect(body.error).toBeTruthy();
      expect(JSON.stringify(body)).not.toMatch(/stack|at |Error:/);
    }
    expect(uploadedFiles()).toEqual([]);
  });

  it("recusa corpo sem arquivo", async () => {
    await login();
    expect((await POST(uploadRequest("texto"))).status).toBe(400);
    expect((await POST(uploadRequest(null))).status).toBe(400);
  });

  it("recusa pelo Content-Length antes de ler o corpo", async () => {
    await login();
    const request = uploadRequest(new Blob([await jpeg()]), "foto.jpg", {
      origin: ORIGIN,
      "content-length": String(20 * 1024 * 1024),
    });
    expect((await POST(request)).status).toBe(413);
  });
});

describe("GET /uploads/[file] (driver local)", () => {
  it("serve a imagem enviada com cabeçalhos seguros", async () => {
    await login();
    const { url } = (await (await POST(uploadRequest(new Blob([await jpeg()])))).json()) as { url: string };
    const file = path.basename(url);
    const response = await GET(new Request(`${ORIGIN}${url}`), { params: Promise.resolve({ file }) });
    expect(response.status).toBe(200);
    expect(response.headers.get("content-type")).toBe("image/jpeg");
    expect(response.headers.get("x-content-type-options")).toBe("nosniff");
    expect(response.headers.get("content-security-policy")).toBe("default-src 'none'; sandbox");
  });

  it("devolve 404 para nomes fora do padrão, inclusive tentativa de sair da pasta", async () => {
    for (const file of ["../../.env", "..%2F..%2Fpackage.json", "x.svg", "0123456789abcdef0123456789abcdef.html", "0123456789abcdef0123456789abcdef.jpg"]) {
      const response = await GET(new Request(`${ORIGIN}/uploads/x`), { params: Promise.resolve({ file }) });
      expect(response.status, file).toBe(404);
    }
  });
});
