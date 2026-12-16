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
import { ARTICLE_FORM_FIELDS, ARTICLE_LIMITS } from "@/server/articles/schema";
import {
  createArticle,
  deleteArticle,
  publishArticle,
  unpublishArticle,
  updateArticle,
} from "@/server/articles/service";
import { getAdminSession } from "@/server/auth/current-session";
import { logError } from "@/server/log";
import { renderMarkdown } from "@/server/markdown/render";

/** Matérias aparecem na home, nas seções, nas páginas de matéria e no sitemap. */
function revalidateArticles() {
  revalidatePath("/admin");
  revalidatePath("/", "layout");
}

export async function createArticleAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const session = await getAdminSession();
  if (!session) return UNAUTHORIZED;
  let id: string;
  try {
    const result = await createArticle(pickFields(formData, ARTICLE_FORM_FIELDS), session.user.id);
    if (!result.ok) return failure(result);
    id = result.data.id;
  } catch (error) {
    logError("criar matéria", error);
    return INTERNAL_ERROR;
  }
  revalidateArticles();
  redirect(`/admin/materias/${id}`);
}

export async function updateArticleAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  if (!(await getAdminSession())) return UNAUTHORIZED;
  try {
    const result = await updateArticle(formId(formData), pickFields(formData, ARTICLE_FORM_FIELDS));
    if (!result.ok) return failure(result);
  } catch (error) {
    logError("editar matéria", error);
    return INTERNAL_ERROR;
  }
  revalidateArticles();
  return { ok: true, message: "Matéria salva." };
}

export async function publishArticleAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  if (!(await getAdminSession())) return UNAUTHORIZED;
  try {
    const result = await publishArticle(formId(formData));
    if (!result.ok) return failure(result);
    const scheduled = result.data.publishedAt && result.data.publishedAt.getTime() > Date.now();
    revalidateArticles();
    return { ok: true, message: scheduled ? "Matéria agendada." : "Matéria publicada." };
  } catch (error) {
    logError("publicar matéria", error);
    return INTERNAL_ERROR;
  }
}

export async function unpublishArticleAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  if (!(await getAdminSession())) return UNAUTHORIZED;
  try {
    const result = await unpublishArticle(formId(formData));
    if (!result.ok) return failure(result);
  } catch (error) {
    logError("despublicar matéria", error);
    return INTERNAL_ERROR;
  }
  revalidateArticles();
  return { ok: true, message: "Matéria voltou para rascunho." };
}

export async function deleteArticleAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  if (!(await getAdminSession())) return UNAUTHORIZED;
  if (!isDeletionConfirmed(formData)) return CONFIRMATION_REQUIRED;
  try {
    const result = await deleteArticle(formId(formData));
    if (!result.ok) return failure(result);
  } catch (error) {
    logError("excluir matéria", error);
    return INTERNAL_ERROR;
  }
  revalidateArticles();
  redirect("/admin");
}

/** Pré-visualização do corpo, renderizada pelo mesmo caminho sanitizado das páginas públicas. */
export async function previewMarkdownAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  if (!(await getAdminSession())) return UNAUTHORIZED;
  const body = formData.get("body");
  if (typeof body !== "string" || body.length > ARTICLE_LIMITS.body) {
    return { ok: false, code: "INVALID", error: "Corpo inválido para pré-visualização." };
  }
  try {
    return { ok: true, html: await renderMarkdown(body) };
  } catch (error) {
    logError("pré-visualizar markdown", error);
    return INTERNAL_ERROR;
  }
}
