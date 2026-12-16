import "./load-env";

import { createAdmin } from "@/server/auth/admin-accounts";
import { PASSWORD_MIN_LENGTH } from "@/server/auth/password";
import { closeDb } from "@/server/db/client";

import { createPrompter, printErrors } from "./prompt";

async function main() {
  const prompt = createPrompter();
  try {
    console.log("Criar a conta da redatora.");
    const name = await prompt.ask("Nome: ");
    const email = await prompt.ask("E-mail: ");
    const password = await prompt.askHidden(`Senha (mínimo ${PASSWORD_MIN_LENGTH} caracteres): `);
    const confirmation = await prompt.askHidden("Confirme a senha: ");

    if (password !== confirmation) {
      console.error("As senhas não conferem.");
      return 1;
    }

    const result = await createAdmin({ name, email, password });
    if (!result.ok) {
      console.error("Não foi possível criar a conta:");
      printErrors(result.errors);
      return 1;
    }
    console.log(`Conta criada para ${email.trim().toLowerCase()}.`);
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
    // Sem detalhes: o erro pode conter a URL de conexão com a senha do banco.
    console.error("Falha inesperada. Confira DATABASE_URL e se as migrations foram aplicadas.");
    process.exitCode = 1;
  },
);
