import { randomBytes } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";

import { put } from "@vercel/blob";

import { getEnv } from "@/server/env";

export type StoredImage = { url: string };

/** Nome aleatório de 128 bits: não revela o nome original nem permite adivinhar outros arquivos. */
export function randomFileName(extension: string) {
  return `${randomBytes(16).toString("hex")}.${extension}`;
}

export function localUploadDir() {
  return path.resolve(process.cwd(), getEnv().UPLOAD_DIR);
}

/** Grava a imagem já reprocessada no destino configurado e devolve a URL pública. */
export async function storeImage(buffer: Buffer, extension: string, contentType: string): Promise<StoredImage> {
  const env = getEnv();
  const name = randomFileName(extension);

  if (env.STORAGE_DRIVER === "blob") {
    const blob = await put(`capas/${name}`, buffer, {
      access: "public",
      contentType,
      addRandomSuffix: false,
      allowOverwrite: false,
      token: env.BLOB_READ_WRITE_TOKEN,
    });
    return { url: blob.url };
  }

  // Driver local: só para desenvolvimento e testes (ver DECISIONS.md).
  const dir = localUploadDir();
  await mkdir(dir, { recursive: true });
  await writeFile(path.join(dir, name), buffer, { flag: "wx" });
  return { url: `/uploads/${name}` };
}
