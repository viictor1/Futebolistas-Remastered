import { z } from "zod";

import { optionalSlugField, resolveSlug, SLUG_UNAVAILABLE_MESSAGE } from "@/lib/slug";
import { requiredText, text } from "@/server/validation";

export const sectionInputSchema = z
  .object({
    name: requiredText("O nome", 80),
    slug: optionalSlugField,
    description: text("A descrição", 500),
  })
  .transform((input) => ({ ...input, slug: resolveSlug(input.slug, input.name) }))
  .refine((input) => input.slug !== "", { path: ["slug"], message: SLUG_UNAVAILABLE_MESSAGE });

export type SectionInput = z.infer<typeof sectionInputSchema>;
