import sharp from "sharp";

export const MAX_UPLOAD_BYTES = 5 * 1024 * 1024;
/** Teto de pixels para decodificar: protege contra "bombas" de descompressão. */
const MAX_INPUT_PIXELS = 40_000_000;
const MAX_DIMENSION = 2000;

export type ImageFormat = "jpeg" | "png" | "webp";

const EXTENSIONS: Record<string, ImageFormat> = { jpg: "jpeg", jpeg: "jpeg", png: "png", webp: "webp" };
const OUTPUT: Record<ImageFormat, { contentType: string; extension: string }> = {
  jpeg: { contentType: "image/jpeg", extension: "jpg" },
  png: { contentType: "image/png", extension: "png" },
  webp: { contentType: "image/webp", extension: "webp" },
};

const startsWith = (bytes: Uint8Array, signature: number[], offset = 0) =>
  bytes.length >= offset + signature.length && signature.every((byte, i) => bytes[offset + i] === byte);

/** Tipo da imagem pelos primeiros bytes ("magic numbers"), nunca pela extensão. */
export function detectImageType(bytes: Uint8Array): ImageFormat | null {
  if (startsWith(bytes, [0xff, 0xd8, 0xff])) return "jpeg";
  if (startsWith(bytes, [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])) return "png";
  // "RIFF" .... "WEBP"
  if (startsWith(bytes, [0x52, 0x49, 0x46, 0x46]) && startsWith(bytes, [0x57, 0x45, 0x42, 0x50], 8)) return "webp";
  return null;
}

export type UploadValidation = { ok: true; format: ImageFormat } | { ok: false; error: string };

export function validateUpload({ name, bytes }: { name: string; bytes: Uint8Array }): UploadValidation {
  if (bytes.length > MAX_UPLOAD_BYTES) return { ok: false, error: "A imagem pode ter no máximo 5 MB." };
  if (bytes.length === 0) return { ok: false, error: "O arquivo está vazio." };

  const match = /^[^.].*\.([a-z0-9]+)$/i.exec(name);
  const declared = match ? EXTENSIONS[match[1]!.toLowerCase()] : undefined;
  if (!declared) return { ok: false, error: "Envie uma imagem JPEG, PNG ou WebP." };

  const detected = detectImageType(bytes);
  if (!detected) return { ok: false, error: "O arquivo não é uma imagem JPEG, PNG ou WebP válida." };
  if (detected !== declared) return { ok: false, error: "A extensão do arquivo não corresponde ao conteúdo." };

  return { ok: true, format: detected };
}

/**
 * Decodifica e regrava a imagem no mesmo formato. O sharp não copia metadados (EXIF, GPS, XMP)
 * a menos que se peça, então a saída sai limpa. A orientação do EXIF é aplicada antes.
 * Bytes que só imitam o cabeçalho de uma imagem falham na decodificação.
 */
export async function processImage(bytes: Uint8Array, format: ImageFormat) {
  const pipeline = sharp(bytes, { limitInputPixels: MAX_INPUT_PIXELS, failOn: "error" });
  const metadata = await pipeline.metadata();
  if (metadata.format !== format) throw new Error("conteúdo da imagem não corresponde ao tipo detectado");

  const resized = pipeline
    .rotate()
    .resize({ width: MAX_DIMENSION, height: MAX_DIMENSION, fit: "inside", withoutEnlargement: true });
  const encoded =
    format === "jpeg"
      ? resized.jpeg({ quality: 82, mozjpeg: true })
      : format === "png"
        ? resized.png({ compressionLevel: 9 })
        : resized.webp({ quality: 82 });

  return { buffer: await encoded.toBuffer(), ...OUTPUT[format] };
}
