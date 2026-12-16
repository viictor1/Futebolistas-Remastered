# Decisões: Proteção do repositório no GitHub

- **Configuração por script versionado** (`scripts/github/protect-repo.sh`), idempotente, para
  poder refazer ou conferir a proteção depois.
- **Ruleset "Proteger main" sem exigir pull request**, porque os commits vão direto para a main.
  Bloqueia force push e exclusão da branch.
- **O ruleset exige que os checks do CI e do Gitleaks passem.** No GitHub, essa regra vale também
  para push direto: o commit precisa ter passado nos checks em outra branch antes de a main
  aceitá-lo. Por isso o CI também roda em `ci/**`, e o fluxo de envio passa a ser:
  `git push origin HEAD:ci/<nome>`, esperar o CI ficar verde e então `git push origin main`.
  Sem isso, um commit com testes quebrados chegaria à main.
- **O teste do ruleset usa uma branch temporária `teste-ruleset/<timestamp>`**, incluída na
  regra só durante o teste e com dois commits que já passaram no CI. Assim só a regra de force
  push pode explicar a recusa. Depois a branch sai da regra e é apagada (a regra também bloqueia
  exclusão).
- **`gh` instalado em `~/.local/bin`** a partir da release oficial, com checksum conferido, sem
  `sudo`. Login pelo navegador (device flow), com o token no chaveiro do sistema.
- **Conferir o ruleset depois de rodar o script, não só confiar na saída.** Em dezembro de 2026
  o ruleset não existia (`gh api repos/<repo>/rulesets` devolvia `[]` e a main aparecia como
  "Branch not protected"), e um commit entrou na main com o e2e vermelho (issue #10). O script
  só acrescenta a exigência dos checks quando já há um run verde do CI na main, e o teste de
  force push precisa de dois. Com o CI vermelho desde o teste e2e da leitora, nada disso
  acontecia. O script foi rodado de novo depois de o CI voltar a ficar verde.
