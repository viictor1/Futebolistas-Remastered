# Segurança

Resumo das proteções do Futebolistas e dos riscos conhecidos. As decisões e seus motivos estão em
[`DECISIONS.md`](./DECISIONS.md).

> Documento em construção: as seções sobre a aplicação são completadas na revisão final de
> segurança da primeira fase.

## Segredos

- Segredos ficam só em variáveis de ambiente. O `.env` está no `.gitignore`, e o `.env.example`
  documenta cada variável sem valores reais.
- **Gitleaks no pre-commit** (Lefthook): varre os arquivos staged e bloqueia o commit se encontrar
  um segredo. A saída redige o valor encontrado.
- **Gitleaks no GitHub Actions**: varre o histórico inteiro em todo push e pull request, com a
  mesma imagem Docker (fixada por digest) usada localmente.
- O pre-commit falha se não conseguir rodar o Gitleaks (nem binário, nem Docker). É de propósito:
  sem verificação, sem commit.
- Comandos: `pnpm secrets:staged` (o mesmo do pre-commit) e `pnpm secrets:scan` (histórico
  inteiro). Detalhes e o que fazer em caso de bloqueio estão no [README](./README.md#verificação-de-segredos).

### Limitações conhecidas

- O pre-commit pode ser pulado com `git commit --no-verify`. O workflow do GitHub é a segunda
  barreira, mas nesse ponto o segredo já foi enviado ao remoto e precisa ser trocado.
- O Gitleaks detecta padrões conhecidos e textos de alta entropia. Segredos com formato incomum
  podem passar.
- A chave de exemplo da documentação da AWS (`AKIAIOSFODNN7EXAMPLE`) está na lista de exceções
  padrão do Gitleaks e não é bloqueada. Chaves no formato real são.

## Como reportar uma vulnerabilidade

Não abra issue pública. Envie os detalhes para o mantenedor do repositório por e-mail ou pelo
recurso de *private vulnerability reporting* do GitHub.
