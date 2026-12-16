export type StorageDriver = "local" | "blob";

const FILE_NAME = "[0-9a-f]{32}\\.(?:jpg|png|webp)";
const LOCAL_URL = new RegExp(`^/uploads/${FILE_NAME}$`);
const BLOB_HOST = /^[a-z0-9]+\.public\.blob\.vercel-storage\.com$/;
const BLOB_PATH = new RegExp(`^/capas/${FILE_NAME}$`);

/**
 * A capa só pode apontar para um arquivo gerado pelo nosso upload. Assim ninguém grava na
 * matéria uma URL externa (rastreador, imagem de outro site) ou um esquema perigoso.
 */
export function isAllowedCoverUrl(url: string, driver: StorageDriver): boolean {
  if (driver === "local") return LOCAL_URL.test(url);
  try {
    const parsed = new URL(url);
    return (
      parsed.protocol === "https:" &&
      parsed.username === "" &&
      parsed.password === "" &&
      parsed.port === "" &&
      parsed.search === "" &&
      parsed.hash === "" &&
      BLOB_HOST.test(parsed.hostname) &&
      BLOB_PATH.test(parsed.pathname)
    );
  } catch {
    return false;
  }
}
