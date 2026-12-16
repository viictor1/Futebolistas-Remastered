# Decisões: Ambiente do Claude Code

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
- **ESLint e typecheck rodam antes de cada `git commit` do Claude, não depois de cada edição.**
  No TDD o código fica quebrado de propósito entre um passo e outro, e cada falha esperada
  voltava para o contexto como erro (gastando tokens e induzindo "consertos" fora de hora). Como
  o projeto faz um commit por ciclo, a checagem continua acontecendo a cada ciclo. O ESLint olha
  os `.ts`/`.tsx` alterados em relação ao HEAD mais os novos (não só o stage, porque o comando
  costuma ser `git add ... && git commit`); o typecheck é do projeto inteiro (incremental),
  porque mudar um arquivo pode quebrar tipos em outro. Commits feitos à mão continuam cobertos
  pelo CI.
- **A saída devolvida pelos hooks é curta e sem cores**: só os 10 primeiros erros de tipo, o
  reporter `dot` do Vitest e `NO_COLOR=1` (o Vitest trata `FORCE_COLOR=0` como cores ligadas, e
  os códigos ANSI quase dobravam o tamanho da saída no JSON).
