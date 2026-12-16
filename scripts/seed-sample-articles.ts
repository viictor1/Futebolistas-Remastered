import "./load-env";

import { eq } from "drizzle-orm";

import { closeDb, getDb } from "@/server/db/client";
import { articles, users } from "@/server/db/schema";

const SAMPLE_ARTICLES = [
  {
    title: "CBF anuncia novo calendário do Brasileirão Feminino para 2027",
    slug: "cbf-anuncia-novo-calendario-brasileirao-feminino-2027",
    summary:
      "Entidade confirma mudanças nas datas da competição após pressão de clubes e atletas por um calendário mais estável.",
    body: "A Confederação Brasileira de Futebol divulgou nesta semana o novo calendário do Campeonato Brasileiro Feminino para a temporada de 2027. A mudança atende a um pedido antigo de clubes e jogadoras, que reclamavam da falta de previsibilidade nas datas da competição.\n\nSegundo a CBF, a nova tabela busca evitar conflitos com janelas internacionais e dar mais tempo de preparação às equipes entre as fases da competição.",
    daysAgo: 1,
  },
  {
    title: "Verba para o futebol feminino cresce, mas distribuição segue desigual entre clubes",
    slug: "verba-futebol-feminino-cresce-distribuicao-desigual-clubes",
    summary:
      "Levantamento mostra que o aumento de investimentos está concentrado em poucos clubes de grande porte, enquanto times menores seguem com estrutura precária.",
    body: "Um levantamento independente sobre os investimentos no futebol feminino brasileiro aponta crescimento no volume total de recursos destinados à modalidade nos últimos dois anos. No entanto, a distribuição desse dinheiro permanece concentrada em um pequeno grupo de clubes.\n\nEspecialistas ouvidos apontam que a falta de políticas públicas e de exigências mais claras das federações estaduais ajuda a manter essa desigualdade.",
    daysAgo: 3,
  },
  {
    title: "Entenda a disputa política por trás da expansão da Série A2",
    slug: "disputa-politica-expansao-serie-a2-futebol-feminino",
    summary:
      "Bastidores mostram divergências entre federações estaduais e a CBF sobre o número de vagas e critérios de acesso à segunda divisão.",
    body: "A proposta de expansão da Série A2 do futebol feminino nacional tem gerado divergências entre a CBF e federações estaduais. No centro do debate está o número de vagas destinado a cada região do país e os critérios esportivos usados para defini-las.\n\nRepresentantes de federações do Nordeste e do Norte afirmam que o modelo atual favorece clubes do Sudeste e do Sul, historicamente mais estruturados.",
    daysAgo: 6,
  },
] as const;

async function main() {
  const db = getDb();
  const [admin] = await db.select({ id: users.id }).from(users).limit(1);

  if (!admin) {
    console.error("Nenhum usuário encontrado. Rode `pnpm create-admin` primeiro.");
    return 1;
  }

  for (const sample of SAMPLE_ARTICLES) {
    const publishedAt = new Date(Date.now() - sample.daysAgo * 24 * 60 * 60 * 1000);
    const [existing] = await db.select({ id: articles.id }).from(articles).where(eq(articles.slug, sample.slug)).limit(1);

    if (existing) {
      await db
        .update(articles)
        .set({
          title: sample.title,
          summary: sample.summary,
          body: sample.body,
          status: "publicada",
          publishedAt,
        })
        .where(eq(articles.id, existing.id));
      console.log(`Atualizada: ${sample.slug}`);
      continue;
    }

    await db.insert(articles).values({
      title: sample.title,
      slug: sample.slug,
      summary: sample.summary,
      body: sample.body,
      authorId: admin.id,
      status: "publicada",
      publishedAt,
    });
    console.log(`Criada: ${sample.slug}`);
  }

  return 0;
}

main().then(
  (code) => {
    process.exitCode = code;
  },
  (error) => {
    console.error("Falha ao criar matérias de exemplo:", error);
    process.exitCode = 1;
  },
).finally(() => closeDb());
