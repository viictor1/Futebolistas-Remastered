# Decisões: Site público

- **Todas as páginas são dinâmicas** (`dynamic = "force-dynamic"` no layout raiz). A CSP com
  nonce já exige renderização por requisição, e assim uma matéria agendada aparece na home, na
  própria URL e no sitemap assim que chega a hora, sem revalidação nem cron. O volume de leitura
  de um site com uma redatora não justifica cache por enquanto.
- **Grupo de rotas `(public)`** com o cabeçalho e o rodapé do site. O painel fica fora dele e não
  herda a navegação pública. A página 404 e a de erro ficam na raiz e servem às duas áreas.
- **Página de erro genérica.** Ela não mostra `error.message` nem o `digest`: os detalhes ficam
  só no log do servidor.
- **`generateMetadata` e a página compartilham a consulta via `cache` do React**, uma ida ao
  banco por requisição. Matéria inexistente (ou não publicada) dá 404.
- **Open Graph e Twitter Card** com título, resumo, autora, datas e a capa quando houver.
  `metadataBase` vem da `APP_URL`, para as URLs saírem absolutas.
- **Sem seções.** O site original (2022) nunca teve esse conceito: a redatora publica matérias
  direto, sem agrupá-las. Mantivemos a fidelidade ao original e tiramos um campo obrigatório do
  formulário da redatora — ela só preenche o essencial (título, resumo, corpo, capa e data).
- **`sitemap.xml` e `robots.txt` gerados pelo Next**, a partir das mesmas consultas públicas. O
  `robots.txt` só pede que robôs evitem `/admin` e `/api/`; a proteção real continua sendo a
  sessão (e o `noindex` do painel).
- **Mobile-first nos componentes públicos.** O enfeite do cabeçalho ("FUTEBOL FEMININO") só
  aparece do `sm` para cima (`hidden sm:flex`), porque sua largura fixa (`w-[170px]`) ao lado do
  logo em `text-6xl` estourava a largura da tela no celular e causava rolagem horizontal. O card
  do carrossel ocupa 85% da largura da tela no celular (`w-[85%] sm:w-64`), com a ponta do
  próximo card aparecendo, e a capa preenche a largura do card (`object-cover`) em vez do
  quadradinho central do desktop (`object-contain`).
- **Tema claro forçado** (`colorScheme: "only light"` no `viewport` do layout raiz, mais
  `color-scheme: only light` em `globals.css`), contra o escurecimento automático que o
  navegador do celular aplica por cima da paleta clara do site. O Samsung Internet com
  "escurecer sites" ligado pode ignorar essa declaração; é uma limitação conhecida, sem solução
  no lado do site.
- **Cabeçalhos de segurança no proxy** (`src/server/security/headers.ts`), aplicados a toda
  resposta: CSP com nonce por requisição (`script-src`/`style-src` com `'nonce-…'` e
  `'strict-dynamic'`, sem `unsafe-inline`; `'unsafe-eval'` só em desenvolvimento, que o React
  usa para reconstruir stack traces), `img-src` liberando `blob:`, `data:` e o domínio do
  Vercel Blob (as capas das matérias), `frame-ancestors 'none'`, `object-src 'none'`,
  `base-uri 'self'`, `form-action 'self'` e `upgrade-insecure-requests` fora de dev. Junto:
  HSTS (2 anos, `includeSubDomains`), `X-Content-Type-Options: nosniff`,
  `X-Frame-Options: DENY`, `Referrer-Policy: strict-origin-when-cross-origin` e
  `Permissions-Policy` zerando câmera/microfone/geolocalização. A rota `/uploads/[file]` mantém
  sua própria CSP restritiva (`default-src 'none'; sandbox`), por servir arquivo binário fora do
  HTML da página.
