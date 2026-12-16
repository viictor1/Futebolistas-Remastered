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
