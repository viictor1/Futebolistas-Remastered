#!/usr/bin/env bash
# Configura a proteção do repositório no GitHub. Precisa do `gh` autenticado com permissão de
# administrador no repositório (`gh auth login`).
#
#   scripts/github/protect-repo.sh            # com exigência de CI no ruleset
#   scripts/github/protect-repo.sh --sem-ci   # só bloqueio de force push e exclusão
#
# O que faz:
#   1. mostra a conta autenticada e a visibilidade do repositório;
#   2. ativa secret scanning e push protection;
#   3. cria (ou atualiza) o ruleset "Proteger main": bloqueia force push e exclusão da main e,
#      se o CI já rodou com sucesso na main, exige que os checks do CI e do Gitleaks passem;
#   4. testa o ruleset com um force push numa branch temporária coberta pela mesma regra,
#      confirma o bloqueio, tira a branch da regra e a apaga;
#   5. imprime o que ficou ativo.
set -euo pipefail

RULESET_NAME="Proteger main"
TEST_PREFIX="teste-ruleset"
GITHUB_ACTIONS_APP_ID=15368
REQUIRED_CHECKS=(
  "Lint, typecheck, build e testes unitários"
  "Testes de integração"
  "Testes end-to-end"
  "Procurar segredos no histórico"
)
with_ci=true
[[ "${1:-}" == "--sem-ci" ]] && with_ci=false

cd "$(git rev-parse --show-toplevel)"
command -v gh >/dev/null || { echo "Instale o GitHub CLI: https://cli.github.com" >&2; exit 1; }

echo "== 1. Autenticação e repositório"
gh auth status
repo="$(gh repo view --json nameWithOwner -q .nameWithOwner)"
visibility="$(gh repo view --json visibility -q .visibility)"
echo "Repositório: $repo ($visibility)"

echo
echo "== 2. Secret scanning e push protection"
if gh api -X PATCH "repos/$repo" --silent --input - <<'JSON'
{ "security_and_analysis": {
    "secret_scanning": { "status": "enabled" },
    "secret_scanning_push_protection": { "status": "enabled" } } }
JSON
then
  echo "Pedido enviado."
else
  echo "AVISO: o GitHub recusou ativar. Em repositórios privados de conta pessoal, secret"
  echo "scanning e push protection exigem GitHub Secret Protection (plano pago) ou tornar o"
  echo "repositório público. Em organizações, um administrador pode ter bloqueado a opção."
fi
gh api "repos/$repo" -q '.security_and_analysis // "sem acesso a security_and_analysis"'

echo
echo "== 3. Ruleset \"$RULESET_NAME\""
ci_runs="$(gh api "repos/$repo/actions/workflows/ci.yml/runs?branch=main&status=success&per_page=1" -q .total_count 2>/dev/null || echo 0)"
rules='[{"type":"deletion"},{"type":"non_fast_forward"}'
if $with_ci && [[ "$ci_runs" -gt 0 ]]; then
  checks="$(printf '%s\n' "${REQUIRED_CHECKS[@]}" | python3 -c "
import json, sys
print(json.dumps([{'context': c, 'integration_id': $GITHUB_ACTIONS_APP_ID} for c in sys.stdin.read().splitlines()]))")"
  rules+=",{\"type\":\"required_status_checks\",\"parameters\":{\"strict_required_status_checks_policy\":false,\"do_not_enforce_on_create\":false,\"required_status_checks\":$checks}}"
  echo "CI já rodou com sucesso na main ($ci_runs vez(es)): exigindo os checks."
elif $with_ci; then
  echo "CI ainda não rodou com sucesso na main: ruleset sem exigência de checks (ver DECISIONS.md)."
fi
rules+=']'

ruleset_body() { # $1 = padrões extras de branch (JSON, ex.: ',"refs/heads/x/**"')
  cat <<JSON
{ "name": "$RULESET_NAME", "target": "branch", "enforcement": "active",
  "conditions": { "ref_name": { "include": ["~DEFAULT_BRANCH"$1], "exclude": [] } },
  "rules": $rules }
JSON
}

ruleset_id="$(gh api "repos/$repo/rulesets" -q ".[] | select(.name == \"$RULESET_NAME\") | .id")"
test_pattern=",\"refs/heads/$TEST_PREFIX/**\""
if [[ -n "$ruleset_id" ]]; then
  ruleset_body "$test_pattern" | gh api -X PUT "repos/$repo/rulesets/$ruleset_id" --silent --input -
else
  ruleset_id="$(ruleset_body "$test_pattern" | gh api -X POST "repos/$repo/rulesets" --input - -q .id)"
fi
echo "Ruleset $ruleset_id ativo (temporariamente cobrindo $TEST_PREFIX/**)."

echo
echo "== 4. Teste: force push numa branch protegida pela mesma regra"
# Usa dois commits da main que já passaram no CI (o CI só roda no último commit de cada push),
# para que só a regra de force push possa recusar a volta para o commit mais antigo.
mapfile -t green < <(gh api "repos/$repo/actions/workflows/ci.yml/runs?branch=main&status=success&per_page=20" \
  -q '.workflow_runs[].head_sha' | awk '!seen[$0]++')
if [[ ${#green[@]} -lt 2 ]]; then
  echo "Preciso de dois commits da main com CI verde para o teste; encontrei ${#green[@]}." >&2
  exit 1
fi
newer_sha="${green[0]}"
older_sha="${green[1]}"
git merge-base --is-ancestor "$older_sha" "$newer_sha" || { echo "Commits do teste fora de ordem." >&2; exit 1; }
branch="$TEST_PREFIX/$(date +%s)"
git push --no-verify origin "$newer_sha:refs/heads/$branch"
if output="$(git push --no-verify --force origin "$older_sha:refs/heads/$branch" 2>&1)"; then
  echo "$output"
  echo "FALHOU: o force push NÃO foi bloqueado. Confira o ruleset no GitHub." >&2
  blocked=false
else
  echo "$output"
  if grep -qiE "rule|declined|non-fast-forward|force" <<<"$output"; then
    echo "OK: o force push foi bloqueado pelo ruleset."
    blocked=true
  else
    echo "FALHOU: o push falhou por outro motivo (veja acima)." >&2
    blocked=false
  fi
fi

# Tira a branch de teste da regra (a exclusão também é bloqueada) e apaga a branch.
ruleset_body "" | gh api -X PUT "repos/$repo/rulesets/$ruleset_id" --silent --input -
git push --no-verify origin --delete "$branch"
echo "Branch de teste apagada; ruleset volta a cobrir só a main."

echo
echo "== 5. Resultado"
gh api "repos/$repo/rulesets/$ruleset_id" -q '{nome: .name, situacao: .enforcement, branches: .conditions.ref_name.include, regras: [.rules[].type]}'
gh api "repos/$repo" -q '.security_and_analysis'
$blocked
