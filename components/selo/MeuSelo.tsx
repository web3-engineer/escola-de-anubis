import Link from "next/link";
import { Leitura } from "@/components/selo/Leitura";
import { Roda } from "@/components/selo/Roda";
import { aspectosFortes } from "@/lib/astro/aspectos";
import { signosPossiveis } from "@/lib/astro/certeza";
import { grauESigno, NOME_CORPO, NOME_SIGNO, nomesDosSignos } from "@/lib/astro/nomes";
import { signoDe } from "@/lib/astro/signos";
import type { Corpo, Mapa, Signo } from "@/lib/astro/tipos";
import { lerAspecto, lerCapitulo, lerCasa, lerNodo, lerPlaneta, lerRaio, lerSigno, type PlanetaPessoal } from "@/lib/conteudo/astro";
import { capitulo as dadosCapitulo } from "@/lib/desperto/capitulos";

const PLANETAS: PlanetaPessoal[] = ["mercurio", "venus", "marte"];

/** O Selo inteiro, para ler com calma: a roda e cada leitura do mapa. */
export function MeuSelo({ nome, mapa, capitulo }: { nome: string; mapa: Mapa; capitulo: number }) {
  const cap = dadosCapitulo(capitulo);
  const { sol } = mapa.corpos;
  const signosSol = signosPossiveis(mapa, "sol");
  const signosLua = signosPossiveis(mapa, "lua");
  const asc = mapa.asc === null ? null : signoDe(mapa.asc);
  const leNodo = lerNodo(mapa.nodoNorte.signo);
  const leCasaNodo = mapa.nodoNorte.casa ? lerCasa(mapa.nodoNorte.casa) : null;
  const leRaio = lerRaio(mapa.raios.dominante);
  const leCap = lerCapitulo(cap.n);
  const aspectos = aspectosFortes(mapa);

  /** "Vênus · 12° Peixes · casa 8"; sem a hora, só o que se sabe. */
  const rotulo = (c: Corpo) => {
    const p = mapa.corpos[c];
    if (!mapa.horaConhecida) return `${NOME_CORPO[c]} · ${signosPossiveis(mapa, c).length > 1 ? "trocava de signo naquele dia" : "o dia inteiro neste signo"}`;
    return `${NOME_CORPO[c]} · ${grauESigno(p.grau, p.signo)}${p.casa ? ` · casa ${p.casa}` : ""}`;
  };
  /** Um texto por signo possível; com dois, cada um leva o nome do signo na frente. */
  const textos = (signos: Signo[], ler: (s: Signo) => string | undefined) => {
    const partes = signos.map((s) => ({ s, texto: ler(s) })).filter((p) => p.texto);
    return partes.map((p) => (signos.length > 1 ? `**Se em ${NOME_SIGNO[p.s]}:** ${p.texto}` : p.texto)).join("\n\n") || undefined;
  };

  return (
    <article>
      <header className="text-center">
        <p className="font-titulo text-sm tracking-[0.22em] text-bronze">MEU SELO</p>
        <h1 className="mt-2 font-titulo text-[2rem] tracking-[0.04em] wrap-anywhere text-ouro">{nome}</h1>
        <p className="mt-2 font-leitura text-lg text-pergaminho/95 italic">
          Sol em {nomesDosSignos(signosSol)} · Lua em {nomesDosSignos(signosLua)}
          {asc ? ` · Ascendente em ${NOME_SIGNO[asc.signo]}` : ""}
        </p>
        <Link href="/selo/caderno" className="mt-3 inline-block font-titulo text-sm tracking-[0.1em] text-ouro underline-offset-4 hover:underline">Meu caderno</Link>
      </header>

      <div className="my-8">
        <Roda mapa={mapa} />
        {!mapa.horaConhecida && (
          <p className="mt-3 text-center text-sm text-cinza">
            Sem a hora do nascimento, o Selo não mostra Ascendente, casas, aspectos nem Raio da Alma, e a roda usa o meio-dia local.{" "}
            <Link href="/rito/nascimento" className="text-ouro underline-offset-4 hover:underline">Informar a hora</Link>
          </p>
        )}
      </div>

      <Leitura
        rotulo={rotulo("sol")}
        titulo={signosSol.length > 1 ? `Sol em ${nomesDosSignos(signosSol)}` : (lerSigno(sol.signo)?.titulo ?? NOME_SIGNO[sol.signo])}
        texto={textos(signosSol, (x) => (signosSol.length > 1 ? lerSigno(x)?.resumo : lerSigno(x)?.corpo))}
      />
      <Leitura rotulo={rotulo("lua")} titulo={`Lua em ${nomesDosSignos(signosLua)}`} texto={textos(signosLua, (x) => lerSigno(x)?.comLua)} />
      {asc && <Leitura rotulo={`Ascendente · ${grauESigno(asc.grau, asc.signo)}`} titulo={`Ascendente em ${NOME_SIGNO[asc.signo]}`} texto={lerSigno(asc.signo)?.ascendente} />}
      {PLANETAS.map((c) => {
        const signos = signosPossiveis(mapa, c);
        const p = mapa.corpos[c];
        const casa = p.casa ? lerCasa(p.casa) : null;
        const retrogrado = mapa.horaConhecida && p.retrogrado ? lerPlaneta(c, p.signo)?.retrogrado : undefined;
        return (
          <Leitura
            key={c}
            rotulo={rotulo(c)}
            titulo={`${NOME_CORPO[c]} em ${nomesDosSignos(signos)}`}
            subtitulo={lerPlaneta(c, p.signo)?.tema}
            texto={[textos(signos, (x) => lerPlaneta(c, x)?.texto), casa?.extra.tema && `**Onde aparece (${casa.titulo.toLowerCase()}):** ${casa.extra.tema.charAt(0).toLowerCase()}${casa.extra.tema.slice(1)}.`, retrogrado].filter(Boolean).join("\n\n") || undefined}
          />
        );
      })}
      {aspectos.length > 0 && (
        <Leitura
          rotulo="Aspectos"
          titulo="As conversas do seu céu"
          subtitulo="Os ângulos mais exatos entre os seus planetas"
          texto={aspectos.map((a) => `**${NOME_CORPO[a.corpoA]} e ${NOME_CORPO[a.corpoB]}, em ${a.aspecto}.** ${lerAspecto(a) ?? ""}`).join("\n\n")}
        />
      )}
      <Leitura
        rotulo={`Missão · ${grauESigno(mapa.nodoNorte.grau, mapa.nodoNorte.signo)}${mapa.nodoNorte.casa ? ` · casa ${mapa.nodoNorte.casa}` : ""}`}
        titulo={leNodo?.titulo ?? `Nodo Norte em ${NOME_SIGNO[mapa.nodoNorte.signo]}`}
        texto={[leNodo?.corpo, leCasaNodo ? `**Na ${leCasaNodo.titulo.toLowerCase()}** (${leCasaNodo.extra.tema ?? ""}): ${leCasaNodo.resumo}` : ""].filter(Boolean).join("\n\n") || undefined}
      />
      <Leitura rotulo={`Raio dominante${mapa.horaConhecida ? "" : " provisório"} · ${mapa.raios.dominante}`} titulo={leRaio ? `${leRaio.titulo} · ${leRaio.extra.nome ?? ""}` : `${mapa.raios.dominante}º Raio`} texto={leRaio?.corpo}>
        <p className="mt-4 text-sm text-cinza">
          Personalidade {mapa.raios.personalidade}
          {mapa.raios.alma !== null ? ` · Alma ${mapa.raios.alma}` : ""}. Os raios vêm da astrologia esotérica de Alice Bailey: uma tradição, não ciência.
        </p>
      </Leitura>
      <Leitura rotulo={`Capítulo ${cap.n} do despertar`} titulo={cap.nome} texto={leCap?.corpo}>
        {leCap?.extra.pratica && (
          <p className="mt-5 border-l-2 border-ouro/60 pl-4 font-leitura text-lg text-pergaminho/95">
            <span className="font-titulo text-sm tracking-[0.15em] text-ouro">PRÁTICA DA SEMANA · </span>
            {leCap.extra.pratica}
          </p>
        )}
      </Leitura>
    </article>
  );
}
