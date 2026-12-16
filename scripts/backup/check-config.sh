#!/usr/bin/env bash
# Usado pelo workflow de backup. Decide se há banco configurado para backup.
# - Sem NEON_BACKUP_URL: avisa e grava configured=false (o workflow termina sem erro).
# - Com URL mas sem BACKUP_AGE_PUBLIC_KEY: erro. Nunca fazemos backup sem criptografia.
set -euo pipefail

output="${GITHUB_OUTPUT:-/dev/stdout}"

if [[ -z "${NEON_BACKUP_URL:-}" ]]; then
  echo "::notice title=Backup não configurado::O secret NEON_BACKUP_URL não existe. O banco de produção ainda não foi configurado para backup; nada foi feito."
  echo "configured=false" >>"$output"
  exit 0
fi

if [[ -z "${BACKUP_AGE_PUBLIC_KEY:-}" ]]; then
  echo "::error title=Chave do backup ausente::NEON_BACKUP_URL existe, mas BACKUP_AGE_PUBLIC_KEY não. Cadastre a chave pública do age; o backup não roda sem criptografia."
  exit 1
fi

echo "configured=true" >>"$output"
