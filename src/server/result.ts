import type { z } from "zod";

export type FieldErrors = Record<string, string[]>;

export type ErrorCode = "INVALID" | "NOT_FOUND" | "CONFLICT";

export type ServiceResult<T> =
  | { ok: true; data: T }
  | { ok: false; code: ErrorCode; error: string; fieldErrors?: FieldErrors };

export const ok = <T>(data: T): ServiceResult<T> => ({ ok: true, data });

export const notFound = (what: string) =>
  ({ ok: false, code: "NOT_FOUND", error: `${what} não encontrada.` }) as const;

export function invalid(error: z.ZodError) {
  const fieldErrors: FieldErrors = {};
  for (const issue of error.issues) {
    const key = String(issue.path[0] ?? "form");
    (fieldErrors[key] ??= []).push(issue.message);
  }
  return { ok: false, code: "INVALID", error: "Confira os campos destacados.", fieldErrors } as const;
}

/** Código de erro do Postgres, que o Drizzle embrulha em `cause`. */
export function pgErrorCode(error: unknown): string | undefined {
  const cause = (error as { cause?: { code?: unknown } } | undefined)?.cause;
  return typeof cause?.code === "string" ? cause.code : undefined;
}

export const PG_UNIQUE_VIOLATION = "23505";
export const PG_FOREIGN_KEY_VIOLATION = "23503";

export type ServiceFailure = Extract<ServiceResult<never>, { ok: false }>;

/** Erro ligado a um campo do formulário, como slug repetido ou seção inexistente. */
export function fieldFailure(code: ErrorCode, field: string, message: string): ServiceFailure {
  return { ok: false, code, error: "Confira os campos destacados.", fieldErrors: { [field]: [message] } };
}

export const fieldConflict = (field: string, message: string) => fieldFailure("CONFLICT", field, message);
