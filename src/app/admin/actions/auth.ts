"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";

import { clientIpFromHeaders } from "@/server/auth/client-ip";
import { endCurrentSession, setSessionCookie } from "@/server/auth/current-session";
import { login } from "@/server/auth/login";
import { PASSWORD_MAX_LENGTH } from "@/server/auth/password";

export type LoginState = { error?: string; email?: string } | undefined;

const GENERIC_ERROR = "E-mail ou senha incorretos.";

const loginSchema = z.object({
  email: z.string().trim().min(1).max(254),
  password: z.string().min(1).max(PASSWORD_MAX_LENGTH),
});

export async function loginAction(_prev: LoginState, formData: FormData): Promise<LoginState> {
  const parsed = loginSchema.safeParse({
    email: formData.get("email"),
    password: formData.get("password"),
  });
  if (!parsed.success) return { error: GENERIC_ERROR };

  const email = parsed.data.email.toLowerCase();
  const ip = clientIpFromHeaders(await headers());
  const result = await login({ email, password: parsed.data.password, ip });

  if (!result.ok) {
    if (result.reason === "rate_limited") {
      const minutes = Math.ceil(result.retryAfterSeconds / 60);
      return {
        error: `Muitas tentativas. Tente de novo em ${minutes} ${minutes === 1 ? "minuto" : "minutos"}.`,
        email,
      };
    }
    return { error: GENERIC_ERROR, email };
  }

  await setSessionCookie(result.token);
  redirect("/admin");
}

export async function logoutAction(): Promise<void> {
  await endCurrentSession();
  redirect("/admin/login");
}
