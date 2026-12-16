// PreToolUse: impede ler, editar ou citar em comandos de shell arquivos de segredo
// (.env, .env.local, .env.production, chaves privadas etc.). Só .env.example é permitido.
import path from "node:path";

import { emit, readStdinJson } from "./lib.mjs";

const SECRET_BASENAME = [
  /^\.env(\..+)?$/i, // .env, .env.local, .env.production...
  /^\.envrc$/i,
  /\.(pem|key|p12|pfx|jks|keystore)$/i,
  /^id_(rsa|dsa|ecdsa|ed25519)$/i,
  /^\.npmrc$/i,
  /^\.netrc$/i,
  /^credentials(\.json)?$/i,
];
const ALLOWED_BASENAME = /^\.env\.example$/i;

function isSecretPath(value) {
  if (typeof value !== "string" || value === "") return false;
  const parts = value.split(/[\\/]/).filter(Boolean);
  if (parts.includes(".vercel")) return true;
  const base = path.basename(value);
  if (ALLOWED_BASENAME.test(base)) return false;
  return SECRET_BASENAME.some((re) => re.test(base));
}

/** Procura menções a arquivos de segredo num comando de shell. */
function shellTouchesSecret(command) {
  if (typeof command !== "string") return null;
  // Separa em "palavras" cortando espaços, aspas, redirecionamentos e operadores.
  const words = command.split(/[\s'"`<>|;&()=,:]+/).filter(Boolean);
  for (const word of words) {
    // Globs como .env* ou .env.* também alcançam os segredos.
    if (/(^|\/)\.env[^/]*[*?[]/.test(word)) return word;
    if (isSecretPath(word)) return word;
  }
  return null;
}

const input = await readStdinJson();
const tool = input.tool_name ?? "";
const args = input.tool_input ?? {};

let hit = null;
if (tool === "Bash") {
  hit = shellTouchesSecret(args.command);
} else {
  for (const key of ["file_path", "path", "notebook_path"]) {
    if (isSecretPath(args[key])) hit = args[key];
  }
  if (!hit && typeof args.glob === "string" && /\.env(?!\.example)/i.test(args.glob)) hit = args.glob;
  if (!hit && tool === "Glob" && typeof args.pattern === "string" && /\.env(?!\.example)/i.test(args.pattern)) {
    hit = args.pattern;
  }
}

if (hit) {
  emit({
    hookSpecificOutput: {
      hookEventName: "PreToolUse",
      permissionDecision: "deny",
      permissionDecisionReason:
        `Bloqueado pelo hook de segredos: "${hit}" parece um arquivo de segredo. ` +
        "Só .env.example pode ser lido ou editado. Peça para a pessoa usuária mexer nesse arquivo.",
    },
  });
}
