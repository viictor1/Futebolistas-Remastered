import sharp from "sharp";
import { describe, expect, it } from "vitest";

import { detectImageType, MAX_UPLOAD_BYTES, processImage, validateUpload } from "./image";

async function makeImage(format: "jpeg" | "png" | "webp", width = 40, height = 30) {
  return sharp({ create: { width, height, channels: 3, background: { r: 200, g: 30, b: 60 } } })
    .withExif({ IFD0: { Artist: "Fotógrafa Secreta", ImageDescription: "Rua X, 123" } })
    .toFormat(format)
    .toBuffer();
}

const SVG = Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"><script>alert(1)</script></svg>');
const HTML = Buffer.from("<!doctype html><html><body><script>alert(1)</script></body></html>");

describe("detectImageType", () => {
  it("reconhece JPEG, PNG e WebP pelos bytes", async () => {
    expect(detectImageType(await makeImage("jpeg"))).toBe("jpeg");
    expect(detectImageType(await makeImage("png"))).toBe("png");
    expect(detectImageType(await makeImage("webp"))).toBe("webp");
  });

  it("não reconhece SVG, HTML, GIF nem arquivo vazio", () => {
    expect(detectImageType(SVG)).toBeNull();
    expect(detectImageType(HTML)).toBeNull();
    expect(detectImageType(Buffer.from("GIF89a"))).toBeNull();
    expect(detectImageType(Buffer.alloc(0))).toBeNull();
  });
});

describe("validateUpload", () => {
  it("aceita JPEG, PNG e WebP com a extensão certa (sem diferenciar maiúsculas)", async () => {
    expect(validateUpload({ name: "foto.JPG", bytes: await makeImage("jpeg") })).toEqual({ ok: true, format: "jpeg" });
    expect(validateUpload({ name: "foto.jpeg", bytes: await makeImage("jpeg") })).toEqual({ ok: true, format: "jpeg" });
    expect(validateUpload({ name: "foto.png", bytes: await makeImage("png") })).toEqual({ ok: true, format: "png" });
    expect(validateUpload({ name: "foto.webp", bytes: await makeImage("webp") })).toEqual({ ok: true, format: "webp" });
  });

  it("recusa SVG, mesmo renomeado para .png", () => {
    expect(validateUpload({ name: "logo.svg", bytes: SVG }).ok).toBe(false);
    expect(validateUpload({ name: "logo.png", bytes: SVG }).ok).toBe(false);
  });

  it("recusa HTML disfarçado de imagem", () => {
    const result = validateUpload({ name: "foto.jpg", bytes: HTML });
    expect(result).toEqual({ ok: false, error: "O arquivo não é uma imagem JPEG, PNG ou WebP válida." });
  });

  it("recusa arquivo acima de 5 MB sem olhar o conteúdo", () => {
    expect(MAX_UPLOAD_BYTES).toBe(5 * 1024 * 1024);
    const big = Buffer.alloc(MAX_UPLOAD_BYTES + 1);
    expect(validateUpload({ name: "foto.jpg", bytes: big })).toEqual({ ok: false, error: "A imagem pode ter no máximo 5 MB." });
  });

  it("recusa extensão trocada", async () => {
    const result = validateUpload({ name: "foto.jpg", bytes: await makeImage("png") });
    expect(result).toEqual({ ok: false, error: "A extensão do arquivo não corresponde ao conteúdo." });
  });

  it("recusa extensões fora da lista e nomes sem extensão", async () => {
    const png = await makeImage("png");
    for (const name of ["foto.gif", "foto.html", "foto.png.html", "foto", ".png"]) {
      expect(validateUpload({ name, bytes: png }).ok, name).toBe(false);
    }
  });
});

describe("processImage", () => {
  it("reprocessa removendo os metadados e mantendo o formato", async () => {
    const original = await makeImage("jpeg");
    expect((await sharp(original).metadata()).exif).toBeDefined();

    const processed = await processImage(original, "jpeg");
    expect(processed.contentType).toBe("image/jpeg");
    expect(processed.extension).toBe("jpg");
    const meta = await sharp(processed.buffer).metadata();
    expect(meta.format).toBe("jpeg");
    expect(meta.exif).toBeUndefined();
    expect(processed.buffer.includes(Buffer.from("Fotógrafa"))).toBe(false);
  });

  it("reduz imagens muito grandes para no máximo 2000 px", async () => {
    const processed = await processImage(await makeImage("png", 3000, 1000), "png");
    const meta = await sharp(processed.buffer).metadata();
    expect(meta.width).toBe(2000);
    expect(meta.height).toBe(667);
  });

  it("falha com bytes que só começam como JPEG (poliglota)", async () => {
    const polyglot = Buffer.concat([Buffer.from([0xff, 0xd8, 0xff, 0xe0]), HTML]);
    expect(detectImageType(polyglot)).toBe("jpeg");
    await expect(processImage(polyglot, "jpeg")).rejects.toThrow();
  });
});
