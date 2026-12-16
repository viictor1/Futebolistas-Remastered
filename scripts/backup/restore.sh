#!/usr/bin/env bash
# Restaura um backup criptografado num banco Postgres (de preferência vazio).
#
# Uso:
#   RESTORE_DATABASE_URL='postgres://...' \
#     scripts/backup/restore.sh backup.dump.age caminho/da/chave-privada.txt
#
# A chave privada do age fica só na sua máquina. O dump é descriptografado direto para o
# pg_restore, sem gravar o conteúdo em texto puro no disco.
set -euo pipefail

backup="${1:?informe o arquivo .dump.age}"
identity="${2:?informe o arquivo da chave privada do age}"
: "${RESTORE_DATABASE_URL:?defina RESTORE_DATABASE_URL com o banco de destino}"
command -v age >/dev/null || { echo "age não encontrado no PATH." >&2; exit 1; }

# pg_restore precisa ser da mesma versão principal (ou mais nova) do pg_dump que gerou o
# arquivo. Por padrão usa a versão do banco de destino; PG_MAJOR força outra.
if [[ -z "${PG_MAJOR:-}" ]]; then
  version_num="$(docker run --rm --network host -e RESTORE_DATABASE_URL postgres:17-alpine \
    sh -c 'psql "$RESTORE_DATABASE_URL" -XtAc "show server_version_num"' | tr -d '[:space:]')"
  PG_MAJOR=$((version_num / 10000))
fi
echo "Restaurando com pg_restore $PG_MAJOR."

age --decrypt --identity "$identity" "$backup" \
  | docker run --rm -i --network host -e RESTORE_DATABASE_URL "postgres:${PG_MAJOR}-alpine" \
    sh -c 'pg_restore --dbname="$RESTORE_DATABASE_URL" --no-owner --no-privileges --exit-on-error'

echo "Restauração concluída."
