import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "História",
  alternates: { canonical: "/historia" },
};

const GALLERY = [
  { file: "gallery1", source: "A Gazeta", alt: "Recorte de jornal da A Gazeta sobre futebol feminino" },
  { file: "gallery2", source: "Diário da Noite", alt: "Recorte de jornal do Diário da Noite sobre futebol feminino" },
  { file: "gallery3", source: "O Dia", alt: "Recorte de jornal O Dia sobre futebol feminino" },
  { file: "gallery4", source: "Futebol Na Veia", alt: "Foto de jogadoras de futebol feminino, do acervo Futebol Na Veia" },
  { file: "gallery5", source: "Acervo Futebol Feminino", alt: "Foto histórica do acervo Futebol Feminino" },
  { file: "gallery6", source: "Museu do Futebol", alt: "Foto histórica do acervo do Museu do Futebol" },
];

export default function HistoriaPage() {
  return (
    <div className="flex flex-col gap-10">
      <h1 className="text-center text-3xl font-bold tracking-wide text-site-text">HISTÓRIA</h1>

      <ul className="flex gap-5 overflow-x-auto pb-2">
        {GALLERY.map((item) => (
          <li key={item.file} className="flex-none">
            <figure className="flex w-56 flex-col items-center gap-2 bg-white p-4 shadow-[0_5px_10px_rgba(0,0,0,0.1)]">
              {/* eslint-disable-next-line @next/next/no-img-element -- next/image usa style inline, bloqueado pela CSP */}
              <img src={`/historia/${item.file}.webp`} alt={item.alt} className="h-40 w-full object-contain" />
              <figcaption className="text-sm text-site-text">Fonte: {item.source}</figcaption>
            </figure>
          </li>
        ))}
      </ul>

      <article className="mx-auto flex max-w-3xl flex-col gap-4 bg-site-box p-6 shadow-[0_5px_10px_5px_rgba(0,0,0,0.1)] sm:p-8">
        <h2 className="text-lg font-bold tracking-wide">A HISTÓRIA DA MULHER NA SOCIEDADE DO ESPORTE</h2>

        <p className="text-justify text-sm">
          Ao decorrer das décadas a função social da mulher na sociedade teve vários significados e muitos
          fundamentados em preconceitos. O esporte reflete em cada década a função atual desse gênero como um
          espelho, então tudo que ia contra a sua imagem era visto como anormal e era oprimido. No início do século
          XX, o homem era a principal instituição de tudo ao redor, apresentando uma visão de superioridade tanto
          de forma psicológica como física, visão essa na qual o sistema econômico capitalista auxiliava na sua
          manutenção.
        </p>

        <blockquote className="text-justify text-sm italic">
          Mesmo no Brasil recente, existiam diferenças entre homem e mulher, relacionando sua submissão a sua
          estrutura física e biológica. Se a diferença entre gêneros era voltada para a relação
          anatômico-fisiológica, o sexo político-ideológico vai comandar a oposição e a descontinuidade sexual do
          corpo, dando arcabouço, justificativa e até impondo diferenças morais aos comportamentos masculinos e
          femininos, estando em acordo com a exigência de uma sociedade burguesa, capitalista, colonial,
          individualista e imperialista existente, também, nos países europeus. (SILVA et al., 2006, p. 8)
        </blockquote>

        <p className="text-justify text-sm">
          Muitos dos problemas e dificuldades que as mulheres no âmbito esportivo (e não apenas nele) tiveram nessa
          época, vem diretamente do papel social masculino e feminino no Brasil. Não só essa função social foi a
          raiz do preconceito, mas também, o principal motor e a principal justificativa até hoje de toda a
          história da modalidade feminina ser prejudicada e menosprezada.
        </p>

        <blockquote className="text-justify text-sm italic">
          Nele a mulher devia gerir a casa, tê-la limpa, cuidar do esposo e dos filhos, ser recatada, ir à missa e
          ser decente. A sexualidade e a fertilidade femininas eram vistas como uma ameaça à honra e um perigo,
          requerendo o controle do homem. A vergonha era interpretada como um código moral que sancionava a
          virgindade e a castidade. Se a mulher se tornasse cúmplice da vergonha, o homem estava obrigado a
          retaliar esse comportamento com o objetivo de recuperar a honra. (SILVA et al., 2006, p. 9)
        </blockquote>

        <p className="text-justify text-sm">
          No começo (deixando claro que, esse começo em si não se dá exatamente quando a mulher começou a se
          entender nos esportes, mas sim quando a história começou a datar esses feitos, conforme Goellner (2004,
          p. 4) “(...) o fato de não terem muita visibilidade quando comparado aos homens, não significa afirmar
          que não tenham existido ou que não estiveram ao longo de determinadas atividades esportivas)” a mulher
          não tinha espaço em nenhum esporte, refletindo assim, seu papel na sociedade como algo sem voz e sem
          lugar, algo que servia e fazia sentido aos homens, sendo assim, a mulher de cabelo amarrado, roupas
          esportivas, sem maquiagem, sem uma postura perfeita, vistas sem a inferioridade que as eram colocadas em
          seus corpos e sua mentalidade, não era algo que os agradavam.
        </p>

        <p className="text-justify text-sm">
          O principal motivo do desagrado se deu pela visão &quot;masculinizada&quot; que os esportes tinham, como
          forma de os homens se afirmarem. Como a mulher era vista como algo delicado, belo e feminino, não poderia
          ser associada a atividades que iriam deixar seu corpo mais forte, que iria propor contato físico e que ia
          contra os princípios de beleza, da natureza e visto como desonra a sua imagem. O que era considerado
          natural para a mulher era a fragilidade do seu corpo em comparação a um homem, e o futebol era visto como
          um esporte violento pelos seus contatos corpo a corpo e logo iria ser proibido à prática feminina, mas não
          impediu essa imagem imposta portanto ser desconstituída (GOELLNER; KESSLER, 2013).
        </p>

        <blockquote className="text-justify text-sm italic">
          O esporte também é lugar para afirmações de hierarquias sociais, segundo Goellner e Kessler (2013, p. 34)
          “(...) construção cultural à qual se agregam discursos, valores e práticas que acabam marcando
          representações de feminilidades e masculinidades que definem, também, posições sociais&quot;. E a
          principal posição da mulher nessa época era como o indivíduo responsável pela maternidade, então quando o
          esporte começou a se fazer importante à elas, a principal justificativa dos homens e médicos desse período
          era que as atividades físicas eram apenas necessárias para reprodução plena de seu papel, logo, como o
          futebol e outros esportes eram vistos como mais agressivos e motivo de demérito a mulher, sua prática foi
          abolida (GOELLNER; KESSLER, 2013). Nesse mesmo tempo, a introdução da mulher aos esportes foi crescendo,
          mesmo havendo uma separação de onde ela deveria estar ou não no mundo desportivo, sempre como torcedoras,
          telespectadoras acompanhadas de seus maridos e filhos; mas, ainda assim, estavam lá.
        </blockquote>

        <blockquote className="text-justify text-sm italic">
          Nas primeiras décadas do século XX aconteceu uma maior inserção das mulheres no campo do esporte, seja nas
          dimensões do lazer, da educação escolar e da competição. É nesse período também, que a ginástica adquire
          importância na escola como uma forma de educação do corpo feminino. Considerada de natureza frágil, à
          menina/mulher são recomendadas atividades físicas capazes de fortalecer seu organismo de forma a fazer com
          que elas pudessem enfrentar os desafios de uma maternidade sadia, considerada nesse período, como a
          primeira função de toda a mulher. (GOELLNER, 2004, p. 5)
        </blockquote>

        <p className="text-justify text-sm">
          Mesmo com tais justificativas de maternidade e também da superioridade de um sexo sobre outro, a mulher ao
          redor do tempo não deixou de praticar futebol, conseguindo enfrentar estes discursos (mas que hoje, mesmo
          raramente, vemos sendo usados) (GOELLNER; KESSLER, 2013). Mediante a essas falas e as crenças nelas, o
          decreto oficial que proibia as mulheres de praticarem futebol veio no ano de 1941 no Governo do presidente
          Getúlio Vargas. Algo que já era visto como prejudicial, inadequado, sofrer tal proibição, foi um dos
          maiores impactos para as mulheres neste desporto, enquanto a modalidade masculina erguia taças pela
          seleção brasileira em 1958, 1962 e 1970, a categoria feminina estava na clandestinidade e na invisibilidade
          do Brasil e do mundo.
        </p>

        <blockquote className="text-justify text-sm italic">
          No campo esportivo, esse retrocesso se fez notório, por exemplo, na elaboração do Decreto-Lei n. 3.199, do
          Conselho Nacional de Desportos, de 14 de abril de 1941, que oficializou a interdição de mulheres em
          algumas modalidades, tais como as lutas, o boxe, o salto com vara, o salto triplo, o decatlo e o pentatlo.
          Tal documento e ideias de incompatibilidade foram reforçados pela Deliberação n. 7 do Conselho Nacional de
          Desportos, que, em 1965, deliberou sobre a interdição das mulheres à prática de lutas de qualquer
          natureza: futebol, futebol de salão, futebol de praia, pólo aquático, rugby, halterofilismo e beisebol.
          (GOELLNER; KESSLER, 2013, p. 35)
        </blockquote>

        <p className="text-justify text-sm">
          Posteriormente, em 1970, quando os movimentos feminista ganhavam força cada vez mais, foi finalmente o fim
          dessa repressão às mulheres em forma de lei. Mas, com o futebol feminino crescendo, jogos e campeonatos
          acontecendo, as mulheres não deixaram de ser vítimas desse preconceito que perdura há anos. Para serem
          levadas a sério, as atletas precisavam aparentar apelos sexualizados e femininos ao público, como terem
          menos de 25 anos, cabelo comprido suficiente para poder amarrar e jogar de maquiagem. Enquanto os homens
          eram aplaudidos pela sua capacidade de jogar, força, mentalidade e tática, as mulheres eram resumidas
          somente aos seus corpos e como eles se apresentavam para a mídia (GOELLNER, 2005).
        </p>

        <p className="text-justify text-sm">
          Mesmo com tais problemas (que ainda se mantém) o futebol protagonizado por mulheres continuou crescendo no
          Brasil, criando suas raízes e tomando seu lugar de direito, com atletas prestigiadas como Sissi, Formiga e
          Marta, com participações em campeonatos, copas e olimpíadas, com mulheres ocupando lugares nas
          organizações de esporte e equipes técnicas, valendo ressaltar que essas participações eram e ainda são em
          sua enorme maioria, inferiores em comparação a atuação dos homens, mas que hoje não passam despercebidas e
          que essas diferenças estão sendo cada vez mais questionadas.
        </p>

        <blockquote className="text-justify text-sm italic">
          Enfim, em se tratando de um país como o Brasil, onde o futebol é discursivamente incorporado à identidade
          nacional, torna-se necessário pensar, o quanto este ainda é, para as mulheres, um espaço não apenas a
          conquistar mas, sobretudo, a ressignificar alguns dos sentidos que a ele estão incorporados de forma a
          afirmar que esse espaço é também seu. Um espaço de sociabilidade e de exercício de liberdades (GOELLNER,
          2005, p. 150).
        </blockquote>

        <h2 className="text-center text-lg font-bold tracking-wide">FUTEBOLISTAS</h2>

        <div className="flex flex-col gap-1 pt-2 text-sm">
          <p className="font-semibold">Os criadores do Futebolistas:</p>
          <p>Ana Julia Sanches — Redatora</p>
          <p>Maria Luísa Garcia — Frontend</p>
          <p>Victor Henrique Gasparoto — Backend</p>
          <p className="pt-2 font-semibold">Orientadores:</p>
          <p>Luciana Mayla de Aquino Franca</p>
          <p>Luís Henrique Pupo Maron</p>
        </div>
      </article>
    </div>
  );
}
