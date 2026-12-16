import { hash, verify } from "@node-rs/argon2";
import { z } from "zod";

export const PASSWORD_MIN_LENGTH = 12;
export const PASSWORD_MAX_LENGTH = 256;

export const passwordSchema = z
  .string()
  .min(PASSWORD_MIN_LENGTH, `A senha precisa ter no mínimo ${PASSWORD_MIN_LENGTH} caracteres.`)
  .max(PASSWORD_MAX_LENGTH, `A senha pode ter no máximo ${PASSWORD_MAX_LENGTH} caracteres.`);

/**
 * Parâmetros recomendados pela OWASP para Argon2id: 19 MiB de memória, 2 iterações e
 * paralelismo 1. O algoritmo padrão do @node-rs/argon2 já é o Argon2id.
 */
const ARGON2_OPTIONS = { memoryCost: 19456, timeCost: 2, parallelism: 1 } as const;

/**
 * Hash de uma senha aleatória descartada, com os mesmos parâmetros. Quando o e-mail não
 * existe, conferimos a senha contra ele para a resposta demorar o mesmo que uma senha errada.
 */
export const DUMMY_PASSWORD_HASH =
  "$argon2id$v=19$m=19456,t=2,p=1$HhYYvtpJzsbi6uMpe4rmyw$vyDYj63U3wREToasn2gglwsf+rMAOJ08CC02egtAkW0";

export function hashPassword(password: string): Promise<string> {
  return hash(password, ARGON2_OPTIONS);
}

export async function verifyPassword(passwordHash: string, password: string): Promise<boolean> {
  try {
    return await verify(passwordHash, password);
  } catch {
    return false;
  }
}
