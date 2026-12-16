import { existsSync } from "node:fs";

/** Carrega o `.env` local nos scripts de linha de comando (o Next faz isso sozinho no app). */
if (existsSync(".env")) process.loadEnvFile(".env");
