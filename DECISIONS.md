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

## Autenticação e sessão

- **Argon2id com os parâmetros da OWASP** (19 MiB, 2 iterações, paralelismo 1). Senha de 12 a
  256 caracteres. O limite superior evita que alguém mande uma "senha" de megabytes para gastar
  CPU do servidor.
- **Hash falso fixo para e-mail inexistente.** A senha é conferida contra um hash Argon2id com os
  mesmos parâmetros, então os dois casos custam o mesmo. Um teste garante que os parâmetros do
  hash falso acompanham os reais.
- **Bloqueio: 5 falhas num intervalo de até 15 minutos bloqueiam por 15 minutos a partir da
  quinta falha**, separadamente por IP e por e-mail. Uma janela deslizante pura liberaria antes
  dos 15 minutos quando as falhas estão espalhadas; a regra escolhida é a mais restritiva.
  Durante o bloqueio a senha nem é conferida e a tentativa não é registrada.
- **Login bem-sucedido não zera as falhas anteriores.** É mais restritivo e mais simples. O custo
  é que a redatora, depois de errar 4 vezes e acertar, pode ser bloqueada se errar de novo
  dentro da janela.
- **A mensagem de bloqueio é diferente da de senha errada** ("Muitas tentativas..."), para a
  redatora saber que precisa esperar. Isso não revela se o e-mail existe, porque e-mails
  inexistentes também são bloqueados.
- **Tentativas guardam IP e e-mail em texto, e são apagadas depois de 24 horas.** Guardar só um
  hash do IP não protegeria nada (o espaço de IPv4 é pequeno) e complicaria a investigação de
  ataques. A senha digitada nunca é gravada.
- **IP vem de `x-real-ip` ou do primeiro item de `x-forwarded-for`, validado com `isIP`.** Na
  Vercel esses cabeçalhos são definidos pela plataforma. Valores inválidos viram
  `desconhecido`, que compartilha um único balde de tentativas (mais restritivo).
- **Cookie `__Host-sessao`** com `Max-Age` de 7 dias. A validade real é a do banco, renovada no
  máximo uma vez por hora para não escrever a cada requisição. Como Server Components não
  gravam cookies, o proxy renova o `Max-Age` do cookie em navegações GET dentro de `/admin`. O
  proxy não decide acesso.
- **Logout e troca de senha apagam sessões no banco.** A troca de senha encerra todas as sessões
  da conta, para o caso de a senha antiga ter vazado.
- **O login sempre redireciona para `/admin`**, sem parâmetro de retorno, para não abrir espaço
  para open redirect.
- **O painel confere o papel `admin`**, além da sessão. Quando houver leitores com conta, uma
  sessão de leitor não abre o painel.
- **Scripts com respostas por linha quando o stdin não é um terminal.** Assim os scripts podem
  ser testados de verdade, rodando o processo com o banco de teste. No terminal a senha não
  aparece na tela.
- **Mensagens de erro inesperado dos scripts não imprimem o erro original**, que pode conter a
  URL de conexão com a senha do banco.
- **Testes de Server Actions simulam só `next/headers` e `next/cache`** (o contexto da
  requisição do Next). O banco é o Postgres de teste de verdade.

## Upload de imagens

- **Upload por Route Handler (`POST /api/admin/uploads`), não por Server Action.** Server Actions
  têm limite de corpo de 1 MB por padrão, e o Route Handler deixa explícitas as checagens de
  Origin e de sessão, nessa ordem, antes de ler o corpo.
- **Origin obrigatório e igual à `APP_URL`.** Sem Origin, a requisição é recusada (403). Em
  desenvolvimento, acesse o site pelo mesmo endereço da `APP_URL` (ex.: `localhost`, não
  `127.0.0.1`).
- **Validação do tipo pelos primeiros bytes, com detecção própria**, sem biblioteca extra: são só
  três assinaturas (JPEG, PNG, WebP). A extensão precisa existir, estar na lista e bater com o
  conteúdo. SVG nunca é aceito: ele pode conter scripts.
- **Reprocessamento com sharp no mesmo formato da entrada.** Sem metadados (o sharp não os copia
  por padrão), com a orientação do EXIF aplicada, no máximo 2000 px e teto de 40 megapixels para
  decodificar (contra bombas de descompressão). Manter o formato evita surpresas com Open Graph,
  já que JPEG é aceito em toda parte. Arquivos que só imitam o cabeçalho falham na decodificação.
- **Nome aleatório de 128 bits** (`crypto.randomBytes`), sem nada do nome original. Grava com
  `allowOverwrite: false` no Blob e `wx` no disco.
- **A capa da matéria só aceita URLs do nosso upload**: `/uploads/<hex>.<ext>` no driver local,
  e `https://<loja>.public.blob.vercel-storage.com/capas/<hex>.<ext>` no Blob. Isso impede gravar
  um pixel de rastreamento ou uma URL `javascript:` como capa.
- **Driver local só para desenvolvimento e testes.** As imagens ficam em `UPLOAD_DIR` e são
  servidas por `/uploads/[file]` com nome validado por regex (sem path traversal), `nosniff` e
  CSP `default-src 'none'; sandbox`. Em produção a validação de ambiente exige o Blob, e essa
  rota responde 404.
- **`<img>` em vez de `next/image`**: o `next/image` adiciona `style` inline, que a CSP bloqueia,
  e a otimização dele é dispensável porque as imagens já são redimensionadas no upload.
- **Limite de corpo da Vercel (4,5 MB).** As funções da Vercel recusam corpos acima de 4,5 MB
  antes de o código rodar. Na prática, em produção o limite efetivo fica um pouco abaixo de
  4,5 MB, e não nos 5 MB pedidos. A regra de 5 MB continua no código e nos testes. O formulário
  trata a resposta 413 da plataforma com a mensagem de tamanho. Se for preciso aceitar 5 MB de
  verdade, o caminho é o upload direto do navegador para o Blob com validação posterior, que
  deixei de fora por ser mais complexo.
- **Imagens antigas não são apagadas** quando a capa é trocada ou a matéria é excluída. É um
  custo pequeno de armazenamento, e uma limpeza periódica pode vir depois.
- **`/* turbopackIgnore: true */` nos caminhos do driver local** (o `path.resolve` da pasta e
  cada `path.join` passado a `readFile`/`writeFile`; marcar só o primeiro não basta). Sem a marca, o
  Turbopack não sabe qual pasta o código vai ler e rastreia o projeto inteiro (inclusive `.env`,
  `.git` e o código-fonte) para dentro da função de `/uploads/[file]`, o que deixa o deploy lento
  e pode estourar o limite de tamanho da Vercel. Restringir a uma subpasta fixa tiraria a
  flexibilidade do `UPLOAD_DIR` que os testes usam, e liberar o acesso só em desenvolvimento não
  basta, porque o e2e roda o build de produção com o driver local. Como em produção o driver é
  sempre o Blob, deixar esse caminho fora do rastreamento não perde nada.
- **`pnpm build:check-trace` no CI**, logo depois do `build`: falha se algum `.nft.json` incluir
  arquivo fora de `node_modules/` e `.next/`. O aviso do build passa despercebido com facilidade,
  e o que importa de fato é o que vai para o pacote da função.

## Site público

- **Todas as páginas são dinâmicas** (`dynamic = "force-dynamic"` no layout raiz). A CSP com
  nonce já exige renderização por requisição, e assim uma matéria agendada aparece na home, na
  seção, na própria URL e no sitemap assim que chega a hora, sem revalidação nem cron. O volume
  de leitura de um site com uma redatora não justifica cache por enquanto.
- **Grupo de rotas `(public)`** com o cabeçalho e o rodapé do site. O painel fica fora dele e não
  herda a navegação pública. A página 404 e a de erro ficam na raiz e servem às duas áreas.
- **Página de erro genérica.** Ela não mostra `error.message` nem o `digest`: os detalhes ficam
  só no log do servidor.
- **`generateMetadata` e a página compartilham a consulta via `cache` do React**, uma ida ao
  banco por requisição. Matéria ou seção inexistente (ou não publicada) dá 404 pelo mesmo
  caminho, sem distinguir os dois casos.
- **Open Graph e Twitter Card** com título, resumo, seção, autora, datas e a capa quando houver.
  `metadataBase` vem da `APP_URL`, para as URLs saírem absolutas.
- **`sitemap.xml` e `robots.txt` gerados pelo Next**, a partir das mesmas consultas públicas. O
  `robots.txt` só pede que robôs evitem `/admin` e `/api/`; a proteção real continua sendo a
  sessão (e o `noindex` do painel).

## Verificação de segredos e CI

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

## Proteção do repositório no GitHub

- **Configuração por script versionado** (`scripts/github/protect-repo.sh`), idempotente, para
  poder refazer ou conferir a proteção depois.
- **Ruleset "Proteger main" sem exigir pull request**, porque os commits vão direto para a main.
  Bloqueia force push e exclusão da branch.
- **O ruleset exige que os checks do CI e do Gitleaks passem.** No GitHub, essa regra vale também
  para push direto: o commit precisa ter passado nos checks em outra branch antes de a main
  aceitá-lo. Por isso o CI também roda em `ci/**`, e o fluxo de envio passa a ser:
  `git push origin HEAD:ci/<nome>`, esperar o CI ficar verde e então `git push origin main`.
  Sem isso, um commit com testes quebrados chegaria à main.
- **O teste do ruleset usa uma branch temporária `teste-ruleset/<timestamp>`**, incluída na
  regra só durante o teste e com dois commits que já passaram no CI. Assim só a regra de force
  push pode explicar a recusa. Depois a branch sai da regra e é apagada (a regra também bloqueia
  exclusão).
- **`gh` instalado em `~/.local/bin`** a partir da release oficial, com checksum conferido, sem
  `sudo`. Login pelo navegador (device flow), com o token no chaveiro do sistema.

## Backup

- **Criptografia com age e chave pública no GitHub.** O Actions só consegue criptografar, nunca
  abrir os backups. A chave privada fica só com quem restaura.
- **O dump nunca toca o disco em texto puro**: o `pg_dump` vai direto para o `age` por pipe, e
  na restauração o `age` vai direto para o `pg_restore`.
- **pg_dump na mesma versão principal do servidor, descoberta na hora** (`show
  server_version_num`), rodando na imagem `postgres:<versão>-alpine`. Quando o Neon atualizar o
  Postgres, o backup acompanha sem mudar o workflow.
- **age v1.4.0 baixado da release oficial com SHA-256 conferido**, em vez do pacote do Ubuntu
  (1.1), que não criptografa para as chaves pós-quânticas que o `age-keygen` atual gera por
  padrão.
- **Sem `NEON_BACKUP_URL`, o workflow termina com sucesso e um aviso.** Com a URL, mas sem a
  chave pública, ele falha: um backup sem criptografia nunca é a alternativa.
- **URL do banco passada por variável de ambiente** aos containers, nunca como argumento de
  linha de comando.
- **Formato custom do `pg_dump`, sem dono e sem privilégios** (`--no-owner --no-privileges`),
  para o backup poder ser restaurado num Postgres local com outro usuário.
- **Usuário só de leitura recomendado para o backup.** O SQL do README foi testado no teste de
  fumaça, que também confirma que esse usuário não consegue apagar dados.
- **Artefatos com retenção de 90 dias e compressão desligada** (o arquivo já está compactado e
  criptografado). Para guardar mais tempo, baixe os artefatos para outro lugar.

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
