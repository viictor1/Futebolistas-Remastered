import type { FieldErrors, ServiceResult } from "@/server/result";

/** Estado devolvido pelas Server Actions do painel aos formulários (useActionState). */
export type ActionState =
  | { ok: true; message?: string; html?: string }
  | {
      ok: false;
      code: "UNAUTHORIZED" | "INVALID" | "NOT_FOUND" | "CONFLICT" | "INTERNAL";
      error: string;
      fieldErrors?: FieldErrors;
    }
  | undefined;

export const UNAUTHORIZED = {
  ok: false,
  code: "UNAUTHORIZED",
  error: "Sua sessão expirou ou não é válida. Entre novamente.",
} as const satisfies ActionState;

/** Mensagem genérica: detalhes do erro só vão para o log do servidor. */
export const INTERNAL_ERROR = {
  ok: false,
  code: "INTERNAL",
  error: "Algo deu errado. Tente de novo em instantes.",
} as const satisfies ActionState;

export const CONFIRMATION_REQUIRED = {
  ok: false,
  code: "INVALID",
  error: "Confirme a exclusão antes de continuar.",
} as const satisfies ActionState;

export function failure(result: Extract<ServiceResult<unknown>, { ok: false }>): ActionState {
  return { ok: false, code: result.code, error: result.error, fieldErrors: result.fieldErrors };
}

/** Lê só os campos esperados do FormData. Valores ausentes viram string vazia. */
export function pickFields<K extends string>(formData: FormData, keys: readonly K[]) {
  return Object.fromEntries(keys.map((key) => [key, formData.get(key) ?? ""])) as Record<
    K,
    FormDataEntryValue
  >;
}

export function formId(formData: FormData): string {
  const id = formData.get("id");
  return typeof id === "string" ? id : "";
}

export function isDeletionConfirmed(formData: FormData) {
  return formData.get("confirmacao") === "excluir";
}
