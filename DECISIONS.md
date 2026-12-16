# Decisões

Registro das decisões tomadas durante a reescrita, com o motivo de cada uma. Quando havia
dúvida, a regra foi escolher a opção mais restritiva e mais simples.

## Projeto e ferramentas

- **Next.js 16.5.1, e não 16.5.2.** O pnpm do projeto tem uma política de idade mínima de
  publicação para pacotes (proteção contra ataques de cadeia de suprimentos). A 16.5.2 saiu
  há menos de um dia e só entraria com uma exceção na política. Preferi manter a política
  intacta e usar a versão anterior.
- **`cacheComponents` e `partialPrefetching` desligados.** O create-next-app liga os dois por
  padrão, mas o Partial Prerendering é incompatível com CSP baseada em nonce, que é requisito.
  Com nonce, todas as páginas são renderizadas por requisição.
- **Sem `next/font/google`.** Baixar fontes do Google no build adiciona uma dependência de rede
  e uma origem externa. Usamos a pilha de fontes do sistema até a Ana Julia definir o visual.
- **Build scripts de dependências bloqueados** (`allowBuilds` no `pnpm-workspace.yaml`). `sharp`,
  `esbuild` e `@node-rs/argon2` usam binários pré-compilados e funcionam sem rodar scripts de
  instalação.
- **TypeScript estrito com extras**: `noUncheckedIndexedAccess`, `noImplicitOverride` e
  `noFallthroughCasesInSwitch`, além do `strict`.
- **Postgres local na porta 5434, ligado só em `127.0.0.1`.** Evita conflito com um Postgres já
  instalado na máquina e não expõe o banco de desenvolvimento na rede.
- **Três bancos locais** no mesmo container: `futebolistas` (desenvolvimento),
  `futebolistas_test` (integração) e `futebolistas_e2e` (end-to-end). Os testes apagam os dados
  do próprio banco sem tocar no de desenvolvimento.
- **Testes end-to-end rodam contra o build de produção** (`next build && next start`), porque a
  CSP e os cabeçalhos mudam entre desenvolvimento e produção.
- **Variáveis de ambiente validadas com Zod na primeira leitura**, não no import, para o
  `pnpm build` não precisar do banco. A mensagem de erro cita só os nomes das variáveis.
  Em produção a validação exige `APP_URL` com https e `STORAGE_DRIVER=blob`. A variável
  `ALLOW_INSECURE_LOCALHOST=1` libera http apenas para `localhost`, para os testes end-to-end.

## Banco de dados

- **Driver `postgres` (postgres.js) com Drizzle**, o mesmo para o Neon e para o Postgres local.
  O Neon aceita conexões TCP comuns, então não precisamos de um driver diferente entre
  desenvolvimento, testes e produção. Em produção use a URL *pooled* do Neon; por isso
  `prepare: false` (o PgBouncer em modo transação não aceita prepared statements nomeados).
- **Migrations versionadas em `drizzle/`**, geradas por `pnpm db:generate` e aplicadas por
  `pnpm db:migrate`. Os testes de integração recriam o schema do zero e aplicam todas as
  migrations a cada execução, então uma migration quebrada derruba os testes.
- **Ids UUID aleatórios** em vez de inteiros sequenciais, para não revelar quantas matérias
  existem nem permitir enumeração de ids no painel.
- **Regras repetidas no banco como `CHECK`**: formato do slug, e-mail em minúsculas, matéria
  publicada precisa de data e id de sessão precisa ser um hash SHA-256 em hexadecimal. A
  validação principal é feita com Zod, mas o banco recusa dados inválidos mesmo se algum
  caminho esquecer de validar. A última regra também impede gravar o token puro por engano.
- **Papel do usuário como enum com um único valor (`admin`).** Na segunda fase basta um
  `ALTER TYPE ... ADD VALUE` para incluir leitores, e o painel já confere o papel.
- **Seção com `ON DELETE RESTRICT`.** Excluir uma seção que ainda tem matérias falha, em vez de
  apagar matérias em cascata. A autora também é `RESTRICT`. Sessões são apagadas em cascata
  com o usuário.
- **Status da matéria em português** (`rascunho`, `publicada`), como pedido. Nomes de tabelas e
  colunas em inglês, como o resto do código.

## Ambiente do Claude Code

- **Hooks em Node (`.claude/hooks/*.mjs`), não em shell com `jq`.** Node já é requisito do
  projeto, enquanto o `jq` não vem instalado em todas as máquinas, e o parsing de JSON fica mais
  confiável.
- **Os hooks chamam os binários de `node_modules/.bin` direto**, sem passar pelo `pnpm`. Em algumas
  instalações o `pnpm` é um shim que não pode ser executado sem shell.
- **O bloqueio de segredos cobre os arquivos `.env` e variantes (exceto `.env.example`), `.envrc`,
  chaves privadas (`.pem`, `.key`, `id_rsa`...), `.npmrc`, `.netrc` e `.vercel/`**, tanto pelo
  caminho do arquivo quanto por menções em comandos de shell, incluindo globs. O preço é algum
  falso positivo, como um comando cujo texto apenas cita esses nomes; nesse caso use as
  ferramentas de arquivo.
- **O typecheck pós-edição é do projeto inteiro** (incremental), porque mudar um arquivo pode
  quebrar tipos em outro. Durante a fase vermelha do TDD ele acusa os testes que ainda não têm
  implementação, o que é esperado.
