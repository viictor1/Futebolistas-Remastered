import "./load-env";

import { runMigrations } from "@/server/db/migrate";
import { getEnv } from "@/server/env";

async function main() {
  await runMigrations(getEnv().DATABASE_URL);
  console.log("Migrations aplicadas.");
}

main().catch(() => {
  // Não imprime o erro inteiro: ele pode conter a URL de conexão com a senha.
  console.error("Falha ao aplicar as migrations. Confira DATABASE_URL e se o banco está no ar.");
  process.exitCode = 1;
});
