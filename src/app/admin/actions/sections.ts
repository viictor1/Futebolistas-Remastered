"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import {
  CONFIRMATION_REQUIRED,
  failure,
  formId,
  INTERNAL_ERROR,
  isDeletionConfirmed,
  pickFields,
  UNAUTHORIZED,
  type ActionState,
} from "@/server/actions/action-state";
import { getAdminSession } from "@/server/auth/current-session";
import { logError } from "@/server/log";
import { createSection, deleteSection, updateSection } from "@/server/sections/service";

const FIELDS = ["name", "slug", "description"] as const;

function revalidateSections() {
  revalidatePath("/admin/secoes");
  // Seções aparecem na navegação de todo o site público.
  revalidatePath("/", "layout");
}

export async function createSectionAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  if (!(await getAdminSession())) return UNAUTHORIZED;
  try {
    const result = await createSection(pickFields(formData, FIELDS));
    if (!result.ok) return failure(result);
  } catch (error) {
    logError("criar seção", error);
    return INTERNAL_ERROR;
  }
  revalidateSections();
  redirect("/admin/secoes");
}

export async function updateSectionAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  if (!(await getAdminSession())) return UNAUTHORIZED;
  try {
    const result = await updateSection(formId(formData), pickFields(formData, FIELDS));
    if (!result.ok) return failure(result);
  } catch (error) {
    logError("editar seção", error);
    return INTERNAL_ERROR;
  }
  revalidateSections();
  return { ok: true, message: "Seção salva." };
}

export async function deleteSectionAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  if (!(await getAdminSession())) return UNAUTHORIZED;
  if (!isDeletionConfirmed(formData)) return CONFIRMATION_REQUIRED;
  try {
    const result = await deleteSection(formId(formData));
    if (!result.ok) return failure(result);
  } catch (error) {
    logError("excluir seção", error);
    return INTERNAL_ERROR;
  }
  revalidateSections();
  redirect("/admin/secoes");
}
