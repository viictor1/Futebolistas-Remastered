import { z } from "zod";

import { parseDateTimeLocal } from "@/lib/dates";
import { optionalSlugField, resolveSlug, SLUG_UNAVAILABLE_MESSAGE } from "@/lib/slug";
import { getEnv } from "@/server/env";
import { isAllowedCoverUrl } from "@/server/uploads/cover-url";
import { requiredText, text } from "@/server/validation";

export const ARTICLE_LIMITS = { title: 200, summary: 500, body: 100_000 } as const;

const publishedAtField = text("A data de publicação", 16).transform((value, ctx) => {
  if (value === "") return null;
  const date = parseDateTimeLocal(value);
  if (!date) {
    ctx.addIssue({ code: "custom", message: "Data de publicação inválida." });
    return z.NEVER;
  }
  return date;
});

/** Capa: vazia ou um arquivo gerado pelo nosso upload, no destino configurado. */
const coverUrlField = text("A capa", 500).refine(
  (value) => value === "" || isAllowedCoverUrl(value, getEnv().STORAGE_DRIVER),
  "Capa inválida. Envie a imagem pelo campo de capa.",
);

export const articleInputSchema = z
  .object({
    title: requiredText("O título", ARTICLE_LIMITS.title),
    slug: optionalSlugField,
    summary: requiredText("O resumo", ARTICLE_LIMITS.summary),
    body: z
      .string({ error: "O corpo: valor inválido." })
      .max(ARTICLE_LIMITS.body, `O corpo pode ter no máximo ${ARTICLE_LIMITS.body} caracteres.`)
      .refine((value) => value.trim() !== "", "Escreva o corpo da matéria."),
    sectionId: z.uuid("Escolha uma seção."),
    coverUrl: coverUrlField,
    publishedAt: publishedAtField,
  })
  .transform((input) => ({
    ...input,
    slug: resolveSlug(input.slug, input.title),
    coverUrl: input.coverUrl || null,
  }))
  .refine((input) => input.slug !== "", { path: ["slug"], message: SLUG_UNAVAILABLE_MESSAGE });

export type ArticleInput = z.infer<typeof articleInputSchema>;

export const ARTICLE_FORM_FIELDS = [
  "title",
  "slug",
  "summary",
  "body",
  "sectionId",
  "coverUrl",
  "publishedAt",
] as const;

export const adminStatusFilterSchema = z.enum(["rascunho", "publicada"]).optional().catch(undefined);
