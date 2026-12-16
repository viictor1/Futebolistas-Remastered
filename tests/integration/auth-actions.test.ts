import { beforeEach, describe, expect, it, vi } from "vitest";

import { loginAction, logoutAction } from "@/app/admin/actions/auth";
import { SESSION_COOKIE_NAME } from "@/server/auth/cookie-config";
import { getAdminSession } from "@/server/auth/current-session";
import { getDb } from "@/server/db/client";
import { sessions } from "@/server/db/schema";

import { ADMIN_EMAIL, ADMIN_PASSWORD, createUser } from "../support/factories";
import { cookieJar, resetNextRequest } from "../support/next-headers-mock";
import { expectRedirect } from "../support/next-mocks";

vi.mock("next/headers", () => import("../support/next-headers-mock"));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn(), refresh: vi.fn() }));

function form(data: Record<string, string>) {
  const fd = new FormData();
  for (const [k, v] of Object.entries(data)) fd.set(k, v);
  return fd;
}

beforeEach(() => {
  resetNextRequest();
});

describe("loginAction", () => {
  it("entra, grava o cookie de sessão com os atributos certos e vai para o painel", async () => {
    await createUser();
    await expectRedirect(
      loginAction(undefined, form({ email: ADMIN_EMAIL, password: ADMIN_PASSWORD })),
      "/admin",
    );
    const cookie = cookieJar.get(SESSION_COOKIE_NAME);
    expect(cookie?.value).toMatch(/^[A-Za-z0-9_-]{43}$/);
    expect(cookie?.options).toMatchObject({
      httpOnly: true,
      secure: true,
      sameSite: "lax",
      path: "/",
      maxAge: 604800,
    });
    expect(await getAdminSession()).not.toBeNull();
  });

  it("responde com mensagem genérica para credenciais erradas", async () => {
    await createUser();
    const wrong = await loginAction(undefined, form({ email: ADMIN_EMAIL, password: "senha-errada-123" }));
    const unknown = await loginAction(undefined, form({ email: "x@y.com", password: ADMIN_PASSWORD }));
    expect(wrong).toEqual({ error: "E-mail ou senha incorretos.", email: ADMIN_EMAIL });
    expect(unknown?.error).toBe(wrong?.error);
    expect(cookieJar.get(SESSION_COOKIE_NAME)).toBeUndefined();
  });

  it("recusa entrada malformada com a mesma mensagem", async () => {
    const result = await loginAction(undefined, form({ email: "a".repeat(400), password: "" }));
    expect(result?.error).toBe("E-mail ou senha incorretos.");
  });

  it("avisa quando está bloqueado por excesso de tentativas", async () => {
    await createUser();
    for (let i = 0; i < 5; i++) {
      await loginAction(undefined, form({ email: ADMIN_EMAIL, password: "senha-errada-123" }));
    }
    const result = await loginAction(undefined, form({ email: ADMIN_EMAIL, password: ADMIN_PASSWORD }));
    expect(result?.error).toMatch(/Muitas tentativas\. Tente de novo em 15 minutos\./);
  });
});

describe("logoutAction", () => {
  it("apaga a sessão no banco e o cookie, e volta para o login", async () => {
    await createUser();
    await expectRedirect(
      loginAction(undefined, form({ email: ADMIN_EMAIL, password: ADMIN_PASSWORD })),
      "/admin",
    );
    expect(await getDb().select().from(sessions)).toHaveLength(1);

    await expectRedirect(logoutAction(), "/admin/login");
    expect(await getDb().select().from(sessions)).toHaveLength(0);
    expect(cookieJar.get(SESSION_COOKIE_NAME)?.value).toBe("");
    expect(await getAdminSession()).toBeNull();
  });
});
