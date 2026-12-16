import { z } from "zod";

/** Texto vindo de formulário: recusa arquivos e outros tipos, e corta espaços das pontas. */
export const text = (label: string, max: number) =>
  z
    .string({ error: `${label}: valor inválido.` })
    .trim()
    .max(max, `${label} pode ter no máximo ${max} caracteres.`);

export const requiredText = (label: string, max: number) =>
  text(label, max).min(1, `Informe ${label.toLowerCase()}.`);

export const uuidSchema = z.uuid();

export function isUuid(value: unknown): value is string {
  return uuidSchema.safeParse(value).success;
}
