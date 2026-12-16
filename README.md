# Futebolistas

Site jornalístico sobre a política do futebol feminino brasileiro. A redatora publica matérias
organizadas em seções por um painel administrativo; os leitores só leem, sem conta.

Stack: Next.js (App Router) com TypeScript estrito, Postgres (Neon) com Drizzle ORM, Tailwind,
Vercel Blob para imagens e deploy na Vercel. Testes com Vitest, Testing Library e Playwright.

> Documentação em construção: as seções de instalação, testes e deploy são completadas ao fim da
> primeira fase.

## Verificação de segredos

O repositório tem duas barreiras contra segredos commitados por engano, as duas com o
[Gitleaks](https://github.com/gitleaks/gitleaks):

1. **Pre-commit local** (via [Lefthook](https://lefthook.dev)). O `pnpm install` instala o hook
   pelo script `prepare`. A cada `git commit`, o Gitleaks varre só o que está *staged*. Se achar
   algo parecido com um segredo, o commit é bloqueado e o achado aparece com o valor redigido.
2. **GitHub Actions** (`.github/workflows/gitleaks.yml`). Em todo push e pull request, varre o
   histórico inteiro do repositório.

O script `scripts/gitleaks.sh` usa o binário `gitleaks` se ele estiver instalado. Senão, usa a
imagem Docker oficial, fixada por digest. Sem nenhum dos dois, o pre-commit falha de propósito,
para não deixar commits passarem sem verificação.

### Rodar manualmente

```bash
pnpm secrets:staged   # o que o pre-commit faz: só os arquivos staged
pnpm secrets:scan     # histórico inteiro do repositório
```

Se o hook não estiver instalado (por exemplo, depois de clonar sem rodar `pnpm install`):

```bash
pnpm exec lefthook install
```

### Se o Gitleaks bloquear um commit

- **Segredo de verdade:** tire o valor do arquivo, use uma variável de ambiente (documentada em
  `.env.example`) e considere o segredo comprometido. Gere outro no serviço de origem, mesmo que
  o commit não tenha saído da sua máquina.
- **Falso positivo:** prefira mudar o dado de teste para algo que não pareça um segredo. Se não
  der, adicione o *fingerprint* mostrado pelo Gitleaks a um arquivo `.gitleaksignore`, com um
  comentário explicando o motivo, e peça revisão.
- Não use `git commit --no-verify` para pular o hook. O workflow do GitHub vai achar o segredo de
  qualquer jeito, e aí ele já estará no histórico remoto.
