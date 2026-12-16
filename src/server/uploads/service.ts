import { MAX_UPLOAD_BYTES, processImage, validateUpload } from "./image";
import { storeImage } from "./storage";

export type UploadResult = { ok: true; url: string } | { ok: false; error: string };

const INVALID_IMAGE = "Não foi possível ler a imagem. Envie um JPEG, PNG ou WebP válido.";

/** Valida pelos bytes, reprocessa (sem metadados) e grava com nome aleatório. */
export async function uploadCoverImage(file: File): Promise<UploadResult> {
  // Recusa pelo tamanho declarado antes de ler o conteúdo para a memória.
  if (file.size > MAX_UPLOAD_BYTES) return { ok: false, error: "A imagem pode ter no máximo 5 MB." };

  const bytes = new Uint8Array(await file.arrayBuffer());
  const validation = validateUpload({ name: file.name, bytes });
  if (!validation.ok) return validation;

  let processed;
  try {
    processed = await processImage(bytes, validation.format);
  } catch {
    return { ok: false, error: INVALID_IMAGE };
  }

  const stored = await storeImage(processed.buffer, processed.extension, processed.contentType);
  return { ok: true, url: stored.url };
}
