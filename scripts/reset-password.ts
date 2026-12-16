import "./load-env";

import { resetPassword } from "@/server/auth/admin-accounts";
import { PASSWORD_MIN_LENGTH } from "@/server/auth/password";
import { closeDb } from "@/server/db/client";

import { createPrompter, printErrors } from "./prompt";

async function main() {
  const prompt = createPrompter();
  try {
    console.log("Trocar a senha da redatora. Todas as sessões abertas serão encerradas.");
    const email = await prompt.ask("E-mail da conta: ");
    const password = await prompt.askHidden(`Nova senha (mínimo ${PASSWORD_MIN_LENGTH} caracteres): `);
    const confirmation = await prompt.askHidden("Confirme a nova senha: ");

    if (password !== confirmation) {
      console.error("As senhas não conferem.");
      return 1;
    }

    const result = await resetPassword({ email, password });
    if (!result.ok) {
      console.error("Não foi possível trocar a senha:");
      printErrors(result.errors);
      return 1;
    }
    console.log("Senha trocada. Todas as sessões abertas foram encerradas.");
    return 0;
  } finally {
    prompt.close();
    await closeDb();
  }
}

main().then(
  (code) => {
    process.exitCode = code;
  },
  () => {
    console.error("Falha inesperada. Confira DATABASE_URL e se as migrations foram aplicadas.");
    process.exitCode = 1;
  },
);
