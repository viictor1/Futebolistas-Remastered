# Decisões: Autenticação e sessão

- **Argon2id com os parâmetros da OWASP** (19 MiB, 2 iterações, paralelismo 1). Senha de 12 a
  256 caracteres. O limite superior evita que alguém mande uma "senha" de megabytes para gastar
  CPU do servidor.
- **Hash falso fixo para e-mail inexistente.** A senha é conferida contra um hash Argon2id com os
  mesmos parâmetros, então os dois casos custam o mesmo. Um teste garante que os parâmetros do
  hash falso acompanham os reais.
- **Bloqueio: 5 falhas num intervalo de até 15 minutos bloqueiam por 15 minutos a partir da
  quinta falha**, separadamente por IP e por e-mail. Uma janela deslizante pura liberaria antes
  dos 15 minutos quando as falhas estão espalhadas; a regra escolhida é a mais restritiva.
  Durante o bloqueio a senha nem é conferida e a tentativa não é registrada.
- **Login bem-sucedido não zera as falhas anteriores.** É mais restritivo e mais simples. O custo
  é que a redatora, depois de errar 4 vezes e acertar, pode ser bloqueada se errar de novo
  dentro da janela.
- **A mensagem de bloqueio é diferente da de senha errada** ("Muitas tentativas..."), para a
  redatora saber que precisa esperar. Isso não revela se o e-mail existe, porque e-mails
  inexistentes também são bloqueados.
- **Tentativas guardam IP e e-mail em texto, e são apagadas depois de 24 horas.** Guardar só um
  hash do IP não protegeria nada (o espaço de IPv4 é pequeno) e complicaria a investigação de
  ataques. A senha digitada nunca é gravada.
- **IP vem de `x-real-ip` ou do primeiro item de `x-forwarded-for`, validado com `isIP`.** Na
  Vercel esses cabeçalhos são definidos pela plataforma. Valores inválidos viram
  `desconhecido`, que compartilha um único balde de tentativas (mais restritivo).
- **Cookie `__Host-sessao`** com `Max-Age` de 7 dias. A validade real é a do banco, renovada no
  máximo uma vez por hora para não escrever a cada requisição. Como Server Components não
  gravam cookies, o proxy renova o `Max-Age` do cookie em navegações GET dentro de `/admin`. O
  proxy não decide acesso.
- **Logout e troca de senha apagam sessões no banco.** A troca de senha encerra todas as sessões
  da conta, para o caso de a senha antiga ter vazado.
- **O login sempre redireciona para `/admin`**, sem parâmetro de retorno, para não abrir espaço
  para open redirect.
- **O painel confere o papel `admin`**, além da sessão. Quando houver leitores com conta, uma
  sessão de leitor não abre o painel.
- **Scripts com respostas por linha quando o stdin não é um terminal.** Assim os scripts podem
  ser testados de verdade, rodando o processo com o banco de teste. No terminal a senha não
  aparece na tela.
- **Mensagens de erro inesperado dos scripts não imprimem o erro original**, que pode conter a
  URL de conexão com a senha do banco.
- **Testes de Server Actions simulam só `next/headers` e `next/cache`** (o contexto da
  requisição do Next). O banco é o Postgres de teste de verdade.
