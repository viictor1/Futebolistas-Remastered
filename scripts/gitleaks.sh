#!/usr/bin/env sh
# Roda o Gitleaks com os argumentos recebidos, a partir da raiz do repositório.
# Usa o binário local se existir; senão, a imagem Docker oficial fixada por digest.
# Sem nenhum dos dois, falha: o pre-commit não deixa passar sem verificar.
set -eu

# ghcr.io/gitleaks/gitleaks:v8.30.1
IMAGE="ghcr.io/gitleaks/gitleaks@sha256:c00b6bd0aeb3071cbcb79009cb16a60dd9e0a7c60e2be9ab65d25e6bc8abbb7f"

cd "$(git rev-parse --show-toplevel)"

if command -v gitleaks >/dev/null 2>&1; then
  exec gitleaks "$@"
fi

if command -v docker >/dev/null 2>&1 && docker info >/dev/null 2>&1; then
  exec docker run --rm \
    --user "$(id -u):$(id -g)" \
    --env HOME=/tmp \
    --network none \
    --volume "$PWD:/repo:ro" \
    --workdir /repo \
    "$IMAGE" "$@"
fi

echo "Gitleaks não encontrado. Instale o gitleaks (https://github.com/gitleaks/gitleaks)" >&2
echo "ou deixe o Docker rodando para usar a imagem oficial." >&2
exit 1
