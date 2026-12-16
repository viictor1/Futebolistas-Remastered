import { eq } from "drizzle-orm";
import { z } from "zod";

import { getDb } from "@/server/db/client";
import { users } from "@/server/db/schema";

import { normalizeEmail } from "./login";
import { hashPassword, passwordSchema } from "./password";
import { invalidateUserSessions } from "./session";

type FieldErrors = Record<string, string[]>;
export type AccountResult = { ok: true; userId: string } | { ok: false; errors: FieldErrors };

const emailSchema = z
  .string()
  .transform(normalizeEmail)
  .pipe(z.email("Informe um e-mail válido.").max(254, "E-mail longo demais."));

const createAdminSchema = z.object({
  name: z.string().trim().min(1, "Informe o nome.").max(100, "Nome longo demais."),
  email: emailSchema,
  password: passwordSchema,
});

const resetPasswordSchema = z.object({ email: emailSchema, password: passwordSchema });

function fieldErrors(error: z.ZodError): FieldErrors {
  return z.flattenError(error).fieldErrors as FieldErrors;
}

function isUniqueViolation(error: unknown) {
  const cause = (error as { cause?: { code?: string } }).cause;
  return cause?.code === "23505";
}

/** Usado pelo script `pnpm create-admin`. Não existe cadastro pela web. */
export async function createAdmin(input: {
  name: string;
  email: string;
  password: string;
}): Promise<AccountResult> {
  const parsed = createAdminSchema.safeParse(input);
  if (!parsed.success) return { ok: false, errors: fieldErrors(parsed.error) };

  try {
    const [user] = await getDb()
      .insert(users)
      .values({
        name: parsed.data.name,
        email: parsed.data.email,
        passwordHash: await hashPassword(parsed.data.password),
        role: "admin",
      })
      .returning({ id: users.id });
    return { ok: true, userId: user!.id };
  } catch (error) {
    if (isUniqueViolation(error)) {
      return { ok: false, errors: { email: ["Já existe uma conta com esse e-mail."] } };
    }
    throw error;
  }
}

/** Usado pelo script `pnpm reset-password`. Troca a senha e encerra todas as sessões abertas. */
export async function resetPassword(input: {
  email: string;
  password: string;
}): Promise<AccountResult> {
  const parsed = resetPasswordSchema.safeParse(input);
  if (!parsed.success) return { ok: false, errors: fieldErrors(parsed.error) };

  const [user] = await getDb()
    .update(users)
    .set({ passwordHash: await hashPassword(parsed.data.password) })
    .where(eq(users.email, parsed.data.email))
    .returning({ id: users.id });
  if (!user) return { ok: false, errors: { email: ["Nenhuma conta com esse e-mail."] } };

  await invalidateUserSessions(user.id);
  return { ok: true, userId: user.id };
}
