import { asc, eq, sql } from "drizzle-orm";

import { getDb } from "@/server/db/client";
import { sections, type Section } from "@/server/db/schema";
import {
  invalid,
  notFound,
  ok,
  PG_FOREIGN_KEY_VIOLATION,
  PG_UNIQUE_VIOLATION,
  pgErrorCode,
  type ServiceResult,
} from "@/server/result";
import { isUuid } from "@/server/validation";

import { sectionInputSchema } from "./schema";

const DUPLICATE_SLUG = {
  ok: false,
  code: "CONFLICT",
  error: "Confira os campos destacados.",
  fieldErrors: { slug: ["Já existe uma seção com esse slug."] },
} as const;

export function listSections(): Promise<Section[]> {
  return getDb().select().from(sections).orderBy(asc(sections.name));
}

export async function getSectionById(id: string): Promise<Section | null> {
  if (!isUuid(id)) return null;
  const [section] = await getDb().select().from(sections).where(eq(sections.id, id)).limit(1);
  return section ?? null;
}

export async function createSection(raw: unknown): Promise<ServiceResult<Section>> {
  const parsed = sectionInputSchema.safeParse(raw);
  if (!parsed.success) return invalid(parsed.error);
  try {
    const [section] = await getDb().insert(sections).values(parsed.data).returning();
    return ok(section!);
  } catch (error) {
    if (pgErrorCode(error) === PG_UNIQUE_VIOLATION) return DUPLICATE_SLUG;
    throw error;
  }
}

export async function updateSection(id: string, raw: unknown): Promise<ServiceResult<Section>> {
  if (!isUuid(id)) return notFound("Seção");
  const parsed = sectionInputSchema.safeParse(raw);
  if (!parsed.success) return invalid(parsed.error);
  try {
    const [section] = await getDb()
      .update(sections)
      .set({ ...parsed.data, updatedAt: sql`now()` })
      .where(eq(sections.id, id))
      .returning();
    return section ? ok(section) : notFound("Seção");
  } catch (error) {
    if (pgErrorCode(error) === PG_UNIQUE_VIOLATION) return DUPLICATE_SLUG;
    throw error;
  }
}

export async function deleteSection(id: string): Promise<ServiceResult<undefined>> {
  if (!isUuid(id)) return notFound("Seção");
  try {
    const deleted = await getDb().delete(sections).where(eq(sections.id, id)).returning({ id: sections.id });
    return deleted.length > 0 ? ok(undefined) : notFound("Seção");
  } catch (error) {
    if (pgErrorCode(error) === PG_FOREIGN_KEY_VIOLATION) {
      return {
        ok: false,
        code: "CONFLICT",
        error: "Esta seção ainda tem matérias. Mova ou exclua as matérias antes de excluir a seção.",
      };
    }
    throw error;
  }
}
