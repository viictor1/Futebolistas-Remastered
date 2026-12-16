import { z } from "zod";

export const SLUG_MAX_LENGTH = 120;
const SLUG_REGEX = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

const SLUG_FORMAT_MESSAGE =
  "Use só letras minúsculas sem acento, números e hífens (ex.: politica-cbf).";

export const slugSchema = z
  .string()
  .max(SLUG_MAX_LENGTH, `O slug pode ter no máximo ${SLUG_MAX_LENGTH} caracteres.`)
  .regex(SLUG_REGEX, SLUG_FORMAT_MESSAGE);

/** Campo de formulário: vazio significa "gerar a partir do título/nome". */
export const optionalSlugField = z
  .string({ error: "O slug: valor inválido." })
  .trim()
  .max(SLUG_MAX_LENGTH, `O slug pode ter no máximo ${SLUG_MAX_LENGTH} caracteres.`)
  .refine((value) => value === "" || SLUG_REGEX.test(value), SLUG_FORMAT_MESSAGE);

/** Usa o slug informado ou gera um a partir do texto. Devolve "" se não der para gerar. */
export function resolveSlug(slug: string, fallbackText: string) {
  return slug || slugify(fallbackText);
}

export const SLUG_UNAVAILABLE_MESSAGE =
  "Não foi possível gerar um slug a partir do texto. Informe um slug.";

/** "Política do Futebol" -> "politica-do-futebol". */
export function slugify(text: string): string {
  return text
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, SLUG_MAX_LENGTH)
    .replace(/-+$/, "");
}
