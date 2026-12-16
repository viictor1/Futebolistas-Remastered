# Decisões: Site público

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
