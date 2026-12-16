# Futebolistas

Site jornalístico sobre a política do futebol feminino brasileiro. A redatora publica matérias
organizadas em seções por um painel administrativo; os leitores só leem, sem conta.

Stack: Next.js (App Router) com TypeScript estrito, Postgres (Neon) com Drizzle ORM, Tailwind,
Vercel Blob para imagens e deploy na Vercel. Testes com Vitest, Testing Library e Playwright.

> Documentação em construção: as seções de instalação, testes e deploy são completadas ao fim da
> primeira fase.

## Backup do banco

O workflow `.github/workflows/backup.yml` faz backup do banco de produção (Neon):

- roda todo domingo às 03:17 (horário de Brasília) e também manualmente (aba **Actions** →
  **Backup do banco** → **Run workflow**);
- faz `pg_dump` com a **mesma versão principal do Postgres do Neon**, descoberta na hora;
- criptografa o dump com [age](https://age-encryption.org) usando uma **chave pública**. O dump
  nunca é gravado em texto puro, e a chave privada não fica no repositório nem no GitHub;
- guarda o arquivo `.dump.age` como artefato do workflow por **90 dias**;
- se o secret `NEON_BACKUP_URL` não existir, termina **sem erro**, com o aviso "Backup não
  configurado". Se a URL existir mas a chave pública não, o workflow **falha**: nunca há backup
  sem criptografia.

> O GitHub só roda workflows agendados na branch padrão e os desativa depois de 60 dias sem
> atividade no repositório. Confira de vez em quando se os backups continuam sendo gerados.

### 1. Gerar o par de chaves do age

Instale o age 1.3 ou mais novo (`pacman -S age`, `brew install age` ou
[as releases oficiais](https://github.com/FiloSottile/age/releases)) e, **na sua máquina**:

```bash
age-keygen -o futebolistas-backup.key
# "Public key: age1..." é a chave pública. O arquivo contém a chave PRIVADA.
```

- A **chave privada** (`futebolistas-backup.key`) é o que abre os backups. Guarde-a fora do
  repositório, num gerenciador de senhas ou cofre, de preferência com uma segunda cópia offline.
  Sem ela, os backups não podem ser restaurados.
- A **chave pública** (a linha `age1...`, ou `age-keygen -y futebolistas-backup.key`) vai para o
  GitHub. Ela só serve para criptografar.

### 2. Criar no Neon um usuário só de leitura para o backup

Não use o usuário principal do banco no backup. Se o secret vazar, um usuário só de leitura não
consegue apagar nem alterar nada. No **SQL Editor** do Neon, conectado como o dono das tabelas (o
usuário que roda as migrations):

```sql
CREATE ROLE backup_leitura WITH LOGIN PASSWORD 'troque-por-uma-senha-longa-e-aleatoria';
GRANT CONNECT ON DATABASE neondb TO backup_leitura;
GRANT USAGE ON SCHEMA public, drizzle TO backup_leitura;
GRANT SELECT ON ALL TABLES IN SCHEMA public, drizzle TO backup_leitura;
GRANT SELECT ON ALL SEQUENCES IN SCHEMA public, drizzle TO backup_leitura;
-- Tabelas criadas por migrations futuras também ficam legíveis:
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT SELECT ON TABLES TO backup_leitura;
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT SELECT ON SEQUENCES TO backup_leitura;
```

Troque `neondb` pelo nome do seu banco. Para o backup, use a connection string **direta** (sem
`-pooler` no host), com `sslmode=require`:
`postgresql://backup_leitura:SENHA@ep-xxxx.região.aws.neon.tech/neondb?sslmode=require`.

### 3. Cadastrar os secrets no GitHub

No repositório: **Settings** → **Secrets and variables** → **Actions** → **New repository
secret**:

| Secret                  | Valor                                                     |
| ----------------------- | --------------------------------------------------------- |
| `NEON_BACKUP_URL`       | a URL direta do usuário `backup_leitura` (passo 2)        |
| `BACKUP_AGE_PUBLIC_KEY` | a chave pública `age1...` (passo 1), **nunca a privada**  |

Depois, rode o workflow manualmente uma vez e confira se o artefato aparece no fim da execução.

### 4. Restaurar um backup num banco local

1. Baixe o artefato da execução desejada (aba **Actions** → execução → **Artifacts**) e
   descompacte o `.zip`. Dentro há um arquivo `futebolistas-AAAAMMDDTHHMMSSZ.dump.age`.
2. Suba o Postgres local e crie um banco **vazio** para receber o backup:

   ```bash
   pnpm db:up
   docker compose exec db createdb -U futebolistas futebolistas_restaurado
   ```

3. Restaure com a chave privada (o dump é descriptografado direto para o `pg_restore`, sem passar
   pelo disco em texto puro):

   ```bash
   RESTORE_DATABASE_URL=postgres://futebolistas:futebolistas@localhost:5434/futebolistas_restaurado \
     scripts/backup/restore.sh futebolistas-AAAAMMDDTHHMMSSZ.dump.age ~/caminho/futebolistas-backup.key
   ```

O `pg_restore` precisa ser da mesma versão principal do Postgres do Neon ou mais nova. O script
usa a versão do banco de destino; se o Neon estiver numa versão mais nova que o Postgres local,
force com `PG_MAJOR=18` (por exemplo) na frente do comando.

### Testar o fluxo localmente

```bash
pnpm db:up
pnpm backup:test   # precisa de age e age-keygen no PATH
```

O teste cria no Postgres local um banco com o schema real e dados de exemplo, um usuário só de
leitura com o SQL acima, faz o backup criptografado e confere que nenhum dado aparece legível no
arquivo e que outra chave não abre o backup. Depois restaura num banco vazio e compara origem e
destino. No fim, apaga tudo o que criou.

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
