# Decisões: Upload de imagens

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
