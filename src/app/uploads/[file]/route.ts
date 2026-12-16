import { readFile } from "node:fs/promises";
import path from "node:path";

import { getEnv } from "@/server/env";
import { localUploadDir } from "@/server/uploads/storage";

const FILE_NAME = /^[0-9a-f]{32}\.(jpg|png|webp)$/;
const CONTENT_TYPES: Record<string, string> = { jpg: "image/jpeg", png: "image/png", webp: "image/webp" };

const notFound = () => new Response("Não encontrado", { status: 404 });

/**
 * Serve as imagens do driver local (desenvolvimento e testes). Em produção as imagens vêm do
 * Vercel Blob e esta rota responde 404. O nome é validado por regex antes de tocar o disco,
 * o que impede sair da pasta de uploads.
 */
export async function GET(_request: Request, { params }: { params: Promise<{ file: string }> }) {
  if (getEnv().STORAGE_DRIVER !== "local") return notFound();

  const { file } = await params;
  const match = FILE_NAME.exec(file);
  if (!match) return notFound();

  let data: Buffer;
  try {
    data = await readFile(path.join(/* turbopackIgnore: true */ localUploadDir(), file));
  } catch {
    return notFound();
  }

  return new Response(new Uint8Array(data), {
    headers: {
      "Content-Type": CONTENT_TYPES[match[1]!]!,
      "Cache-Control": "public, max-age=31536000, immutable",
      "X-Content-Type-Options": "nosniff",
      "Content-Security-Policy": "default-src 'none'; sandbox",
    },
  });
}
