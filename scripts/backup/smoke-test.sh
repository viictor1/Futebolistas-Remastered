#!/usr/bin/env bash
# Teste do fluxo completo de backup contra o Postgres local do Docker Compose:
# usuário só de leitura -> pg_dump criptografado com age -> restauração num banco vazio -> comparação.
# Uso: pnpm db:up && scripts/backup/smoke-test.sh   (precisa de age e age-keygen no PATH)
set -euo pipefail

cd "$(git rev-parse --show-toplevel)"
psql_admin() { docker compose exec -T db psql -U futebolistas -v ON_ERROR_STOP=1 -qtAX "$@"; }

HOST="localhost:5434"
SOURCE_DB="backup_origem"
TARGET_DB="backup_destino"
RO_ROLE="backup_leitura"
RO_PASSWORD="senha-local-so-para-teste"
drop_test_databases() {
  psql_admin -d futebolistas -c "drop database if exists $SOURCE_DB" -c "drop database if exists $TARGET_DB" \
    -c "drop role if exists $RO_ROLE" >/dev/null 2>&1 || true
}
drop_test_databases
tmp="$(mktemp -d)"
trap 'rm -rf "$tmp"; drop_test_databases' EXIT

echo "1. Banco de origem com o schema real e dados de exemplo"
psql_admin -d futebolistas -c "create database $SOURCE_DB" -c "create database $TARGET_DB"
DATABASE_URL="postgres://futebolistas:futebolistas@$HOST/$SOURCE_DB" pnpm --silent db:migrate
psql_admin -d "$SOURCE_DB" <<'SQL'
insert into users (email, password_hash, name) values ('ana@futebolistas.com.br', '$argon2id$exemplo', 'Ana Julia');
insert into sections (name, slug, description) values ('Política', 'politica', 'Bastidores da CBF');
insert into articles (title, slug, summary, body, section_id, author_id, status, published_at)
select 'Matéria de teste do backup', 'materia-backup', 'Resumo com acentuação', '# Corpo' || chr(10) || 'Texto **forte**',
       s.id, u.id, 'publicada', now()
from sections s, users u;
SQL

echo "2. Usuário só de leitura (mesmo SQL recomendado no README para o Neon)"
psql_admin -d "$SOURCE_DB" <<SQL
create role $RO_ROLE with login password '$RO_PASSWORD';
grant connect on database $SOURCE_DB to $RO_ROLE;
grant usage on schema public, drizzle to $RO_ROLE;
grant select on all tables in schema public, drizzle to $RO_ROLE;
grant select on all sequences in schema public, drizzle to $RO_ROLE;
alter default privileges in schema public grant select on tables to $RO_ROLE;
alter default privileges in schema public grant select on sequences to $RO_ROLE;
SQL
RO_URL="postgres://$RO_ROLE:$RO_PASSWORD@$HOST/$SOURCE_DB"
if docker run --rm --network host -e RO_URL postgres:17-alpine \
  sh -c 'psql "$RO_URL" -XqtAc "delete from articles"' >/dev/null 2>&1; then
  echo "FALHOU: o usuário de backup conseguiu apagar dados." >&2
  exit 1
fi
echo "   ok: o usuário de backup não consegue escrever."

echo "3. Chaves do age (a privada só existe neste diretório temporário)"
age-keygen -o "$tmp/chave-privada.txt" 2>/dev/null
public_key="$(age-keygen -y "$tmp/chave-privada.txt")"

echo "4. Backup criptografado"
NEON_BACKUP_URL="$RO_URL" BACKUP_AGE_PUBLIC_KEY="$public_key" \
  scripts/backup/dump-encrypted.sh "$tmp/backup.dump.age"
if grep -aq "Matéria de teste do backup\|ana@futebolistas" "$tmp/backup.dump.age"; then
  echo "FALHOU: o arquivo de backup contém texto puro do banco." >&2
  exit 1
fi
echo "   ok: nenhum dado legível no arquivo."

echo "5. Sem a chave privada certa, não abre"
age-keygen -o "$tmp/outra-chave.txt" 2>/dev/null
if age --decrypt --identity "$tmp/outra-chave.txt" "$tmp/backup.dump.age" >/dev/null 2>&1; then
  echo "FALHOU: outra chave abriu o backup." >&2
  exit 1
fi
echo "   ok: outra chave é recusada."

echo "6. Restauração num banco vazio"
RESTORE_DATABASE_URL="postgres://futebolistas:futebolistas@$HOST/$TARGET_DB" \
  scripts/backup/restore.sh "$tmp/backup.dump.age" "$tmp/chave-privada.txt"

echo "7. Comparação origem x destino"
snapshot="select json_build_object(
  'users', (select json_agg(u order by u.id) from users u),
  'sections', (select json_agg(s order by s.id) from sections s),
  'articles', (select json_agg(a order by a.id) from articles a),
  'migrations', (select count(*) from drizzle.__drizzle_migrations))::text"
source_data="$(psql_admin -d "$SOURCE_DB" -c "$snapshot")"
target_data="$(psql_admin -d "$TARGET_DB" -c "$snapshot")"
if [[ "$source_data" != "$target_data" || "$target_data" != *"Matéria de teste do backup"* ]]; then
  echo "FALHOU: os dados restaurados são diferentes da origem." >&2
  exit 1
fi
echo "   ok: dados restaurados idênticos, incluindo o histórico de migrations."

echo "Fluxo de backup e restauração OK."
