import { Leitura } from "@/components/selo/Leitura";
import { MapaVivo, type LeituraDoMapa } from "@/components/selo/MapaVivo";
import { aspectosFortes } from "@/lib/astro/aspectos";
import { signosPossiveis } from "@/lib/astro/certeza";
import { GLIFO_CORPO, grauESigno, NOME_CORPO, NOME_SIGNO, nomesDosSignos } from "@/lib/astro/nomes";
import { signoDe } from "@/lib/astro/signos";
import type { Corpo, Mapa, Signo } from "@/lib/astro/tipos";
import { lerAspecto, lerCapitulo, lerCasa, lerNodo, lerPlaneta, lerRaio, lerSigno, type PlanetaPessoal } from "@/lib/conteudo/astro";
import { capitulo as dadosCapitulo } from "@/lib/desperto/capitulos";

const PLANETAS: PlanetaPessoal[] = ["mercurio", "venus", "marte"];

/** Os planetas lentos: o signo é o da geração inteira; o que é da pessoa é a casa. */
const LENTOS: { corpo: Corpo; move: string }[] = [
  { corpo: "jupiter", move: "Júpiter mostra por onde a sua vida se abre: a fé, a sorte que nasce da confiança e o que você tem para ensinar." },
  { corpo: "saturno", move: "Saturno mostra onde o tempo é o seu mestre: o limite, o esforço e o que só fica de pé quando é construído devagar." },
  { corpo: "urano", move: "Urano mostra onde você rompe o costume: a liberdade, o imprevisto e a ideia que chega antes da hora." },
  { corpo: "netuno", move: "Netuno mostra onde os contornos se desfazem: o sonho, a compaixão e também a ilusão que pede cuidado." },
  { corpo: "plutao", move: "Plutão mostra onde algo em você morre para renascer: o poder, a sombra e o que volta mais verdadeiro." },
];

const texto = (glifo: string) => `${glifo}︎`;

/** O mapa inteiro, para ler com calma: a roda e, a cada toque, uma leitura. */
export function MeuSelo({ nome, mapa, capitulo }: { nome: string; mapa: Mapa; capitulo: number }) {
  const cap = dadosCapitulo(capitulo);
  const { sol } = mapa.corpos;
  const leituras: LeituraDoMapa[] = [];
  const por = (id: string, nome: string, titulo: string, onde: string, conteudo: LeituraDoMapa["conteudo"], glifo?: string) => leituras.push({ id, nome, titulo, onde, conteudo, glifo });
  const signosSol = signosPossiveis(mapa, "sol");
  const signosLua = signosPossiveis(mapa, "lua");
  const asc = mapa.asc === null ? null : signoDe(mapa.asc);
  const leNodo = lerNodo(mapa.nodoNorte.signo);
  const leCasaNodo = mapa.nodoNorte.casa ? lerCasa(mapa.nodoNorte.casa) : null;
  const leRaio = lerRaio(mapa.raios.dominante);
  const leCap = lerCapitulo(cap.n);
  const aspectos = aspectosFortes(mapa);

  /** "12° de Peixes, na casa 8"; sem a hora, só o que se sabe. */
  const onde = (c: Corpo) => {
    const p = mapa.corpos[c];
    if (!mapa.horaConhecida) return signosPossiveis(mapa, c).length > 1 ? "Trocava de signo naquele dia" : "O dia inteiro neste signo";
    return `${grauESigno(p.grau, p.signo).replace("° ", "° de ")}${p.casa ? `, na casa ${p.casa}` : ""}`;
  };
  /** Um texto por signo possível; com dois, cada um leva o nome do signo na frente. */
  const textos = (signos: Signo[], ler: (s: Signo) => string | undefined) => {
    const partes = signos.map((s) => ({ s, texto: ler(s) })).filter((p) => p.texto);
    return partes.map((p) => (signos.length > 1 ? `**Se em ${NOME_SIGNO[p.s]}:** ${p.texto}` : p.texto)).join("\n\n") || undefined;
  };

  const naCasa = (c: Corpo) => {
    const casa = mapa.corpos[c].casa ? lerCasa(mapa.corpos[c].casa) : null;
    return casa?.extra.tema && `**Onde aparece (${casa.titulo.toLowerCase()}):** ${casa.extra.tema.charAt(0).toLowerCase()}${casa.extra.tema.slice(1)}.`;
  };

  por("sol", "Sol", `Sol em ${nomesDosSignos(signosSol)}`, onde("sol"), (
    <Leitura
      titulo={signosSol.length > 1 ? `Sol em ${nomesDosSignos(signosSol)}` : (lerSigno(sol.signo)?.titulo ?? NOME_SIGNO[sol.signo])}
      texto={textos(signosSol, (x) => (signosSol.length > 1 ? lerSigno(x)?.resumo : lerSigno(x)?.corpo))}
    />
  ), texto(GLIFO_CORPO.sol));
  por("lua", "Lua", `Lua em ${nomesDosSignos(signosLua)}`, onde("lua"), <Leitura titulo={`Lua em ${nomesDosSignos(signosLua)}`} texto={textos(signosLua, (x) => lerSigno(x)?.comLua)} />, texto(GLIFO_CORPO.lua));
  if (asc) por("asc", "Ascendente", `Ascendente em ${NOME_SIGNO[asc.signo]}`, grauESigno(asc.grau, asc.signo).replace("° ", "° de "), <Leitura titulo={`Ascendente em ${NOME_SIGNO[asc.signo]}`} texto={lerSigno(asc.signo)?.ascendente} />);
  for (const c of PLANETAS) {
    const signos = signosPossiveis(mapa, c), p = mapa.corpos[c], titulo = `${NOME_CORPO[c]} em ${nomesDosSignos(signos)}`;
    const retrogrado = mapa.horaConhecida && p.retrogrado ? lerPlaneta(c, p.signo)?.retrogrado : undefined;
    por(c, NOME_CORPO[c], titulo, onde(c), <Leitura titulo={titulo} subtitulo={lerPlaneta(c, p.signo)?.tema} texto={[textos(signos, (x) => lerPlaneta(c, x)?.texto), naCasa(c), retrogrado].filter(Boolean).join("\n\n") || undefined} />, texto(GLIFO_CORPO[c]));
  }
  for (const { corpo, move } of LENTOS) {
    const titulo = `${NOME_CORPO[corpo]} em ${nomesDosSignos(signosPossiveis(mapa, corpo))}`;
    const casa = mapa.corpos[corpo].casa ? lerCasa(mapa.corpos[corpo].casa) : null;
    por(corpo, NOME_CORPO[corpo], titulo, onde(corpo), <Leitura titulo={titulo} texto={[move, naCasa(corpo), casa?.resumo].filter(Boolean).join("\n\n")} />, texto(GLIFO_CORPO[corpo]));
  }
  if (aspectos.length > 0) por("aspectos", "Encontros", "As conversas do seu céu", "Os ângulos mais exatos entre os seus astros", (
    <Leitura titulo="As conversas do seu céu" texto={aspectos.map((a) => `**${NOME_CORPO[a.corpoA]} e ${NOME_CORPO[a.corpoB]}, em ${a.aspecto}.** ${lerAspecto(a) ?? ""}`).join("\n\n")} />
  ));
  por("nodo", "Missão", `Nodo Norte em ${NOME_SIGNO[mapa.nodoNorte.signo]}`, `A sua missão${mapa.nodoNorte.casa ? `, na casa ${mapa.nodoNorte.casa}` : ""}`, (
    <Leitura
      titulo={leNodo?.titulo ?? `Nodo Norte em ${NOME_SIGNO[mapa.nodoNorte.signo]}`}
      texto={[leNodo?.corpo, leCasaNodo ? `**Na ${leCasaNodo.titulo.toLowerCase()}** (${leCasaNodo.extra.tema ?? ""}): ${leCasaNodo.resumo}` : ""].filter(Boolean).join("\n\n") || undefined}
    />
  ), "☊︎");
  por("raio", "Raio", leRaio?.titulo ?? `${mapa.raios.dominante}º Raio`, `O seu raio dominante${mapa.horaConhecida ? "" : ", provisório"}`, (
    <Leitura titulo={leRaio ? `${leRaio.titulo}: ${leRaio.extra.nome ?? ""}` : `${mapa.raios.dominante}º Raio`} texto={leRaio?.corpo}>
      <p className="mt-4 text-sm text-cinza">
        Personalidade {mapa.raios.personalidade}
        {mapa.raios.alma !== null ? `, Alma ${mapa.raios.alma}` : ""}. Os raios vêm da astrologia esotérica de Alice Bailey: uma tradição, não ciência.
      </p>
    </Leitura>
  ));
  por("capitulo", "Capítulo", cap.nome, `Capítulo ${cap.n} do seu despertar`, (
    <Leitura titulo={cap.nome} texto={leCap?.corpo}>
      {leCap?.extra.pratica && (
        <p className="mt-5 border-l-2 border-ouro/60 pl-4 font-leitura text-lg text-pergaminho/95">
          <span className="font-titulo text-ouro">Prática da semana: </span>
          {leCap.extra.pratica}
        </p>
      )}
    </Leitura>
  ));

  const resumo = `Sol em ${nomesDosSignos(signosSol)}, Lua em ${nomesDosSignos(signosLua)}${asc ? `, Ascendente em ${NOME_SIGNO[asc.signo]}` : ""}`;
  return <MapaVivo nome={nome} resumo={resumo} mapa={mapa} leituras={leituras} />;
}
