import Link from "next/link";
import { Leitura } from "@/components/selo/Leitura";
import { Roda } from "@/components/selo/Roda";
import { grauESigno, NOME_SIGNO } from "@/lib/astro/nomes";
import { signoDe } from "@/lib/astro/signos";
import type { Mapa } from "@/lib/astro/tipos";
import { lerCapitulo, lerCasa, lerNodo, lerRaio, lerSigno } from "@/lib/conteudo/astro";
import { capitulo as dadosCapitulo } from "@/lib/desperto/capitulos";
import { exigirMembro } from "@/lib/sessao";

export const metadata = { title: "Meu Selo" };

export default async function Selo() {
  const s = await exigirMembro();
  const { data } = await s.supabase.from("charts").select("dados").eq("user_id", s.user.id).single<{ dados: Mapa }>();
  if (!data) return <p className="text-cinza">Seu mapa ainda não foi calculado. Volte ao rito para informar o nascimento.</p>;
  const mapa = data.dados;
  const cap = dadosCapitulo(s.perfil.capitulo ?? 1);
  const sol = mapa.corpos.sol;
  const lua = mapa.corpos.lua;
  const asc = mapa.asc === null ? null : signoDe(mapa.asc);
  const leSol = lerSigno(sol.signo);
  const leLua = lerSigno(lua.signo);
  const leAsc = asc ? lerSigno(asc.signo) : null;
  const leNodo = lerNodo(mapa.nodoNorte.signo);
  const leCasaNodo = mapa.nodoNorte.casa ? lerCasa(mapa.nodoNorte.casa) : null;
  const leRaio = lerRaio(mapa.raios.dominante);
  const leCap = lerCapitulo(cap.n);

  return (
    <article>
      <header className="text-center">
        <p className="font-titulo text-sm tracking-[0.22em] text-bronze">MEU SELO</p>
        <h1 className="mt-2 font-titulo text-[2rem] tracking-[0.04em] wrap-anywhere text-ouro">{s.perfil.nome_exibicao}</h1>
        <p className="mt-2 font-leitura text-lg text-pergaminho/95 italic">
          Sol em {NOME_SIGNO[sol.signo]} · Lua em {NOME_SIGNO[lua.signo]}{!mapa.horaConhecida && " (aproximada)"}
          {asc ? ` · Ascendente em ${NOME_SIGNO[asc.signo]}` : ""}
        </p>
        <Link href="/selo/caderno" className="mt-3 inline-block font-titulo text-sm tracking-[0.1em] text-ouro underline-offset-4 hover:underline">Meu caderno</Link>
      </header>

      <div className="my-8">
        <Roda mapa={mapa} />
        {!mapa.horaConhecida && (
          <p className="mt-3 text-center text-sm text-cinza">
            Sem a hora do nascimento, o mapa usa meio-dia local como aproximação e não mostra Ascendente, casas nem Raio da Alma. A Lua pode mudar de signo ao longo do dia; graus, posições próximas dos limites e o raio dominante são provisórios.{" "}
            <Link href="/rito/nascimento" className="text-ouro underline-offset-4 hover:underline">Informar a hora</Link>
          </p>
        )}
      </div>

      <Leitura rotulo={`Sol · ${grauESigno(sol.grau, sol.signo)}${sol.casa ? ` · casa ${sol.casa}` : ""}`} titulo={leSol?.titulo ?? NOME_SIGNO[sol.signo]} texto={leSol?.corpo} />
      <Leitura rotulo={mapa.horaConhecida ? `Lua · ${grauESigno(lua.grau, lua.signo)}${lua.casa ? ` · casa ${lua.casa}` : ""}` : "Lua · posição aproximada ao meio-dia"} titulo={`Lua em ${NOME_SIGNO[lua.signo]}`} texto={leLua?.comLua} />
      {asc && <Leitura rotulo={`Ascendente · ${grauESigno(asc.grau, asc.signo)}`} titulo={`Ascendente em ${NOME_SIGNO[asc.signo]}`} texto={leAsc?.ascendente} />}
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
