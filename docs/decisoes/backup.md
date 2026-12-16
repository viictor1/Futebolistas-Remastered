# Decisões: Backup

- **Criptografia com age e chave pública no GitHub.** O Actions só consegue criptografar, nunca
  abrir os backups. A chave privada fica só com quem restaura.
- **O dump nunca toca o disco em texto puro**: o `pg_dump` vai direto para o `age` por pipe, e
  na restauração o `age` vai direto para o `pg_restore`.
- **pg_dump na mesma versão principal do servidor, descoberta na hora** (`show
  server_version_num`), rodando na imagem `postgres:<versão>-alpine`. Quando o Neon atualizar o
  Postgres, o backup acompanha sem mudar o workflow.
- **age v1.4.0 baixado da release oficial com SHA-256 conferido**, em vez do pacote do Ubuntu
  (1.1), que não criptografa para as chaves pós-quânticas que o `age-keygen` atual gera por
  padrão.
- **Sem `NEON_BACKUP_URL`, o workflow termina com sucesso e um aviso.** Com a URL, mas sem a
  chave pública, ele falha: um backup sem criptografia nunca é a alternativa.
- **URL do banco passada por variável de ambiente** aos containers, nunca como argumento de
  linha de comando.
- **Formato custom do `pg_dump`, sem dono e sem privilégios** (`--no-owner --no-privileges`),
  para o backup poder ser restaurado num Postgres local com outro usuário.
- **Usuário só de leitura recomendado para o backup.** O SQL do README foi testado no teste de
  fumaça, que também confirma que esse usuário não consegue apagar dados.
- **Artefatos com retenção de 90 dias e compressão desligada** (o arquivo já está compactado e
  criptografado). Para guardar mais tempo, baixe os artefatos para outro lugar.
