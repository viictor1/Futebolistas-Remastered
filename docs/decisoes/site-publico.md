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
- **Redesenho editorial (2026-12), rompendo a fidelidade ao Futebolistas de 2022.** O layout
  original (carrossel de cards, faixa preta de navegação, link "Ler Mais" sublinhado, corpo em
  Markdown sem nenhum estilo) passava a impressão de um site datado. Trocamos por: paleta
  off-white/verde-gramado (`--color-paper`, `--color-ink`, `--color-muted`, `--color-rule`,
  `--color-accent` em `globals.css`), tipografia via `next/font/google` sem CDN (Newsreader
  serifada para títulos e corpo, Inter para interface — saem Poppins e Bebas Neue), cabeçalho
  fixo com navegação simples (Matérias/História, `aria-current` na página atual) no lugar da
  faixa preta, home com uma matéria em destaque mais grade (sem carrossel, sem "Ler Mais": o
  cartão inteiro é o link) e a matéria em coluna única de leitura (`max-w-[68ch]`), sem a caixa
  cinza com sombra.
- **`.article-body` escrito à mão** em `@layer components` de `globals.css` (~60 linhas) em vez
  do plugin `@tailwindcss/typography`, para não adicionar dependência nova; o preview do painel
  (`article-form.tsx`) herda o mesmo estilo de graça, por reusar a classe.
- **Mobile-first nos componentes públicos**, preservado no redesenho: sem rolagem horizontal no
  celular (testado em `tests/e2e/responsive.spec.ts`), capas em `object-cover` preenchendo a
  largura do card.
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
