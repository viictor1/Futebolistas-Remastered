# Decisões: Banco de dados

- **Driver `postgres` (postgres.js) com Drizzle**, o mesmo para o Neon e para o Postgres local.
  O Neon aceita conexões TCP comuns, então não precisamos de um driver diferente entre
  desenvolvimento, testes e produção. Em produção use a URL *pooled* do Neon; por isso
  `prepare: false` (o PgBouncer em modo transação não aceita prepared statements nomeados).
- **Migrations versionadas em `drizzle/`**, geradas por `pnpm db:generate` e aplicadas por
  `pnpm db:migrate`. Os testes de integração recriam o schema do zero e aplicam todas as
  migrations a cada execução, então uma migration quebrada derruba os testes.
- **Ids UUID aleatórios** em vez de inteiros sequenciais, para não revelar quantas matérias
  existem nem permitir enumeração de ids no painel.
- **Regras repetidas no banco como `CHECK`**: formato do slug, e-mail em minúsculas, matéria
  publicada precisa de data e id de sessão precisa ser um hash SHA-256 em hexadecimal. A
  validação principal é feita com Zod, mas o banco recusa dados inválidos mesmo se algum
  caminho esquecer de validar. A última regra também impede gravar o token puro por engano.
- **Papel do usuário como enum com um único valor (`admin`).** Na segunda fase basta um
  `ALTER TYPE ... ADD VALUE` para incluir leitores, e o painel já confere o papel.
- **Seção com `ON DELETE RESTRICT`.** *Superada*: a tabela `sections` e a coluna
  `articles.sectionId` foram removidas (ver `site-publico.md`), por fidelidade ao site original,
  que nunca teve esse conceito. A autora continua `RESTRICT`. Sessões são apagadas em cascata
  com o usuário.
- **Status da matéria em português** (`rascunho`, `publicada`), como pedido. Nomes de tabelas e
  colunas em inglês, como o resto do código.
