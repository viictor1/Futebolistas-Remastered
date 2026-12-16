import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { loginAction } from "@/app/admin/actions/auth";
import { LoginForm } from "@/components/admin/login-form";
import { getAdminSession } from "@/server/auth/current-session";

export const metadata: Metadata = { title: "Entrar" };

export default async function LoginPage() {
  if (await getAdminSession()) redirect("/admin");

  return (
    <main className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center px-4 py-16">
      <h1 className="mb-6 font-serif text-2xl font-bold">Entrar no painel</h1>
      <LoginForm action={loginAction} />
    </main>
  );
}
