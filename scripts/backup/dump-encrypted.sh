#!/usr/bin/env bash
# Faz pg_dump do banco e criptografa com age, sem gravar o dump em texto puro no disco.
#
# Uso:
#   NEON_BACKUP_URL='postgres://...' BACKUP_AGE_PUBLIC_KEY='age1...' \
#     scripts/backup/dump-encrypted.sh caminho/do/backup.dump.age
#
# O pg_dump roda num container `postgres:<versão>-alpine` com a MESMA versão principal do
# servidor, descoberta na hora. A URL do banco vai por variável de ambiente, nunca por argumento
# de linha de comando (que aparece em listagens de processos).
set -euo pipefail

out="${1:?informe o arquivo de saída, ex.: backup.dump.age}"
: "${NEON_BACKUP_URL:?defina NEON_BACKUP_URL}"
: "${BACKUP_AGE_PUBLIC_KEY:?defina BACKUP_AGE_PUBLIC_KEY}"

if [[ ! "$BACKUP_AGE_PUBLIC_KEY" =~ ^age1[a-z0-9]{50,}$ ]]; then
  echo "BACKUP_AGE_PUBLIC_KEY não parece uma chave pública do age (age1...)." >&2
  exit 1
fi
command -v age >/dev/null || { echo "age não encontrado no PATH." >&2; exit 1; }

# Qualquer psql recente serve para perguntar a versão do servidor.
version_num="$(docker run --rm --network host -e NEON_BACKUP_URL postgres:17-alpine \
  sh -c 'psql "$NEON_BACKUP_URL" -XtAc "show server_version_num"' | tr -d '[:space:]')"
if [[ ! "$version_num" =~ ^[0-9]{5,6}$ ]]; then
  echo "Não consegui descobrir a versão do Postgres do servidor." >&2
  exit 1
fi
major=$((version_num / 10000))
echo "Servidor Postgres $major. Usando pg_dump $major."

partial="$out.partial"
trap 'rm -f "$partial"' EXIT

docker run --rm --network host -e NEON_BACKUP_URL "postgres:${major}-alpine" \
  sh -c 'pg_dump --dbname="$NEON_BACKUP_URL" --format=custom --no-owner --no-privileges' \
  | age --encrypt --recipient "$BACKUP_AGE_PUBLIC_KEY" --output "$partial"

# Confere que o arquivo saiu criptografado (cabeçalho do formato age) e não está vazio.
if [[ "$(head -c 21 "$partial")" != "age-encryption.org/v1" ]]; then
  echo "O arquivo gerado não está no formato do age." >&2
  exit 1
fi

mv "$partial" "$out"
trap - EXIT
echo "Backup criptografado em $out ($(wc -c <"$out") bytes)."
