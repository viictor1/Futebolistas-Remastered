import { z } from "zod";

const schema = z
  .object({
    NODE_ENV: z.enum(["development", "production", "test"]).default("development"),
    DATABASE_URL: z.url({ protocol: /^postgres(ql)?$/ }),
    APP_URL: z.url({ protocol: /^https?$/ }).transform((url) => url.replace(/\/+$/, "")),
    STORAGE_DRIVER: z.enum(["local", "blob"]).default("local"),
    UPLOAD_DIR: z.string().min(1).default(".data/uploads"),
    BLOB_READ_WRITE_TOKEN: z.string().optional(),
    // Só para rodar o build de produção em http://localhost (testes end-to-end).
    ALLOW_INSECURE_LOCALHOST: z.enum(["0", "1"]).default("0"),
  })
  .superRefine((env, ctx) => {
    if (env.STORAGE_DRIVER === "blob" && !env.BLOB_READ_WRITE_TOKEN) {
      ctx.addIssue({
        code: "custom",
        path: ["BLOB_READ_WRITE_TOKEN"],
        message: "obrigatório quando STORAGE_DRIVER=blob",
      });
    }

    const localProduction =
      env.ALLOW_INSECURE_LOCALHOST === "1" && new URL(env.APP_URL).hostname === "localhost";
    if (env.NODE_ENV !== "production" || localProduction) return;

    if (!env.APP_URL.startsWith("https://")) {
      ctx.addIssue({ code: "custom", path: ["APP_URL"], message: "precisa ser https em produção" });
    }
    if (env.STORAGE_DRIVER !== "blob") {
      ctx.addIssue({
        code: "custom",
        path: ["STORAGE_DRIVER"],
        message: 'precisa ser "blob" em produção',
      });
    }
  });

export type Env = z.infer<typeof schema>;

/**
 * Valida as variáveis de ambiente. A mensagem de erro cita só os nomes das variáveis,
 * nunca os valores, para não vazar segredos em logs.
 */
export function parseEnv(raw: Record<string, string | undefined>): Env {
  const result = schema.safeParse(raw);
  if (result.success) return result.data;

  const problems = result.error.issues.map((issue) => {
    const key = issue.path.join(".") || "(raiz)";
    const reason = issue.code === "custom" ? issue.message : "ausente ou inválida";
    return `${key}: ${reason}`;
  });
  throw new Error(`Configuração inválida. ${problems.join("; ")}`);
}

let cached: Env | undefined;

/** Lê e valida o ambiente na primeira chamada, e não no import, para o build não precisar do banco. */
export function getEnv(): Env {
  cached ??= parseEnv(process.env);
  return cached;
}
