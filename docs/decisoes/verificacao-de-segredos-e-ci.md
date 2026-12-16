# Decisões: Verificação de segredos e CI

- **Gitleaks pelo Docker quando não há binário local**, com a imagem oficial fixada por digest
  (`v8.30.1`). Não exige instalar nada além do Docker, que já é necessário para o banco local.
  O container roda com o usuário do host, sem rede (`--network none`) e com o repositório
  montado só para leitura.
- **Pre-commit falha fechado.** Se não houver Gitleaks nem Docker, o commit é bloqueado com uma
  mensagem explicando como resolver.
- **Lefthook instalado pelo script `prepare`**, e não pelo script de pós-instalação do pacote,
  que fica bloqueado como os demais (`allowBuilds`).
- **O teste do pre-commit usou uma chave AWS falsa no formato real.** A chave de exemplo da
  documentação da AWS (`AKIAIOSFODNN7EXAMPLE`) está na allowlist padrão do Gitleaks e não seria
  bloqueada. Isso foi confirmado no teste, e o commit de teste foi desfeito localmente antes de
  qualquer envio.
- **Actions fixadas pelo SHA do commit** (com a versão em comentário), permissões só de leitura
  e `persist-credentials: false` no checkout. O Dependabot atualiza os SHAs.
- **CI em três jobs paralelos** (checks, integração, e2e), cada um com seu Postgres como service
  container. Os bancos são criados pelo `POSTGRES_DB` do container, sem script de inicialização.
- **No CI, o Playwright gera também o relatório HTML**, enviado como artefato (14 dias) só quando
  algum teste falha.
- **Node 24 no CI e na Vercel, travado por `"engines": { "node": "24.x" }`.** A Vercel escolhe o
  runtime pelo `engines` e, com `>=22`, usaria a versão mais nova que oferece (26), diferente do
  CI. Travar em 24.x mantém CI, produção e `@types/node` na mesma versão. Subir para o 26 é uma
  mudança deliberada: `engines`, `NODE_VERSION` no CI e `@types/node` juntos.
- **Dependabot ignora versões principais de `typescript` e `@types/node`.** O `@types/node`
  acompanha o runtime (acima). O TypeScript 7 (compilador nativo) não tem a API JavaScript que o
  `typescript-eslint` usa e o lint quebra; reavaliar quando o `typescript-eslint` aceitar o
  TS 7.1 estável (issue typescript-eslint#10940). Ficar no 5.x é a opção mais simples: o TS 7 ao
  lado do 6, como a doc do Next sugere, traria dois compiladores para ganhar só velocidade num
  typecheck de cerca de 1 s.
- **`pnpm audit --prod --audit-level=high` no job de lint/typecheck.** Só dependências de
  produção, falhas de severidade alta ou crítica. Uma vulnerabilidade real apareceu assim que o
  passo foi adicionado: `zod < 4.6.6` (GHSA-mrhx-c7xc-m3w5) vinha por
  `@vercel/blob > @vercel/oidc > @vercel/cli-config`, código só do login por OIDC da CLI da
  Vercel, nunca executado por este app. Resolvido com um `overrides` no `pnpm-workspace.yaml`
  forçando a mesma versão de `zod` já usada diretamente pelo projeto, em vez de ignorar o aviso.
- **O banco e2e é preparado no comando do `webServer`, não num `globalSetup`.** O Playwright
  sobe o `webServer` antes do `globalSetup`; no CI o banco começa vazio, a home respondia 500 e o
  servidor nunca ficava pronto (issue #10). Localmente passava porque o banco guardava as tabelas
  de runs anteriores. `tests/e2e/prepare-db.ts` recria o schema, aplica as migrations e cria a
  conta da redatora antes do `build`, então todo run local começa do mesmo banco vazio do CI.
