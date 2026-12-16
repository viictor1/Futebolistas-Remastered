# Futebolistas

Site jornalístico sobre a política do futebol feminino brasileiro. Uma única redatora (Ana Julia)
publica matérias por um painel administrativo; os leitores só leem, sem conta. Next.js (App Router) + TypeScript estrito, Postgres (Neon) com Drizzle, Tailwind, Vercel
Blob e deploy na Vercel.

@AGENTS.md

## Comandos (pnpm)

- `pnpm db:up` sobe o Postgres local (Docker, porta 5434); `pnpm db:migrate` aplica as migrations
- `pnpm dev` servidor de desenvolvimento
- `pnpm test:unit` unitários e componentes · `pnpm test:integration` integração (precisa do
  `db:up`) · `pnpm test` os dois · `pnpm test:e2e` Playwright contra o build de produção
- `pnpm test:integration:changed` só os testes de integração afetados pelo que mudou desde o
  HEAD, pra rodar localmente durante o ciclo; o CI roda a suíte completa antes do merge
- `pnpm lint` · `pnpm typecheck` · `pnpm build`
- `pnpm db:generate` gera migration depois de mudar `src/server/db/schema.ts`
- `pnpm create-admin` / `pnpm reset-password` gerenciam a conta da redatora

## Como trabalhar

- TDD sempre: teste primeiro, rodar e ver falhar pelo motivo certo, código mínimo para passar,
  refatorar com tudo verde. Um commit pequeno por ciclo, com mensagem descritiva em português.
- Regras de negócio e de segurança em funções puras ou serviços em `src/server/`, separados das
  telas. Componentes visuais em `src/components/` sem lógica de negócio.
- Testes de integração rodam contra o Postgres local, nunca contra mocks do banco.
- Toda decisão relevante vai para `docs/decisoes/<tema>.md` com o motivo (índice em
  `DECISIONS.md`; leia só o arquivo do tema antes de acrescentar, para não duplicar). Na
  dúvida, escolha a opção mais restritiva e mais simples.
- Ao rodar teste manualmente durante o ciclo, rode só o arquivo relevante (ex.:
  `vitest run caminho/do/arquivo.test.ts --reporter=dot`), não a suíte inteira: tudo que aparece
  no terminal entra no contexto, então saída maior que o necessário é desperdício.
- Antes de adicionar dependência, confira se é mantida e amplamente usada. Prefira poucas.
- Docs do Next em `node_modules/next/dist/docs/`: ache o guia do assunto com `grep -rl` e leia só
  o trecho relevante. Nunca leia o diretório inteiro nem arquivos inteiros sem necessidade.

## Segurança (resumo)

- Sem cadastro público. Conta criada e senha trocada só pelos scripts de linha de comando.
- Senha de 12+ caracteres, Argon2id (`@node-rs/argon2`). Sessão própria no banco: token aleatório
  de 32 bytes, só o hash SHA-256 é gravado. Cookie `__Host-`, `HttpOnly`, `Secure`,
  `SameSite=Lax`, 7 dias renovados com o uso. Logout apaga a sessão no banco.
- Rate limit de login no Postgres, por IP e por e-mail: 5 falhas em 15 min bloqueiam por 15 min.
  Mesma mensagem e tempo parecido para e-mail inexistente e senha errada.
- Toda Server Action e todo Route Handler do painel confere a sessão no próprio corpo. Nunca
  confiar só no proxy/middleware. Route Handlers que mudam dados conferem o `Origin`.
- Consultas públicas só veem matérias `publicada` com data de publicação <= agora, por uma única
  função centralizada.
- Validar toda entrada com Zod no servidor (inclusive slugs e parâmetros de URL). Markdown via
  remark/rehype sem HTML cru e com `rehype-sanitize`.
- Upload: só JPEG, PNG e WebP até 5 MB, tipo conferido pelos bytes, reprocessado com `sharp`
  (sem metadados) e salvo com nome aleatório.
- CSP com nonce (sem `unsafe-inline` em scripts), HSTS, `frame-ancestors 'none'`, `nosniff`,
  `Referrer-Policy` e `Permissions-Policy` restritivas.
- Nunca expor stack trace ao usuário. Logs nunca registram senha, token ou cookie. Segredos só em
  variáveis de ambiente; não ler nem editar `.env*` (só `.env.example`).

## Fora do escopo (não implementar, mas não impedir)

Cadastro de leitores, o joguinho de entretenimento, times/jogos/seleções/Copa do Mundo,
comentários e recuperação de senha por e-mail.

## Hooks do Claude Code (`.claude/`)

Bloqueio de arquivos de segredo, ESLint e typecheck antes de cada `git commit` e, antes de
encerrar, os testes unitários afetados pelo que mudou desde o HEAD (a suíte completa roda no
CI antes do merge). Autoteste: `node .claude/hooks/test-hooks.mjs`.
