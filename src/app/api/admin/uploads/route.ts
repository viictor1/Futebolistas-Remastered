import { getAdminSession } from "@/server/auth/current-session";
import { getEnv } from "@/server/env";
import { logError } from "@/server/log";
import { isSameOrigin } from "@/server/security/origin";
import { MAX_UPLOAD_BYTES } from "@/server/uploads/image";
import { uploadCoverImage } from "@/server/uploads/service";

/** Folga para o envelope multipart em volta do arquivo. */
const MAX_BODY_BYTES = MAX_UPLOAD_BYTES + 64 * 1024;

function json(body: unknown, status: number) {
  return Response.json(body, { status, headers: { "Cache-Control": "no-store" } });
}

/** Upload da capa de uma matéria. Só a redatora, só do próprio site. */
export async function POST(request: Request) {
  if (!isSameOrigin(request.headers, getEnv().APP_URL)) {
    return json({ error: "Origem não permitida." }, 403);
  }
  if (!(await getAdminSession())) {
    return json({ error: "Sua sessão expirou ou não é válida. Entre novamente." }, 401);
  }

  const declaredLength = Number(request.headers.get("content-length") ?? "0");
  if (declaredLength > MAX_BODY_BYTES) {
    return json({ error: "A imagem pode ter no máximo 5 MB." }, 413);
  }

  let file: FormDataEntryValue | null;
  try {
    file = (await request.formData()).get("file");
  } catch {
    return json({ error: "Envio inválido." }, 400);
  }
  if (!(file instanceof File)) return json({ error: "Escolha um arquivo de imagem." }, 400);

  try {
    const result = await uploadCoverImage(file);
    return result.ok ? json({ url: result.url }, 201) : json({ error: result.error }, 400);
  } catch (error) {
    logError("upload de capa", error);
    return json({ error: "Não foi possível salvar a imagem. Tente de novo." }, 500);
  }
}
