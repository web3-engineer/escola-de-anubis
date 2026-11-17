"use client";

import { motion, useReducedMotion } from "motion/react";
import { Etapa } from "@/components/rito/Etapa";
import { BotaoLink } from "@/components/ui/Botao";
import { Painel } from "@/components/ui/Painel";
import { GLIFO_CORPO, GLIFO_SIGNO, grauESigno } from "@/lib/astro/nomes";
import { signoDe } from "@/lib/astro/signos";
import type { Mapa } from "@/lib/astro/tipos";
import type { CAPITULOS } from "@/lib/desperto/capitulos";

type Capitulo = (typeof CAPITULOS)[number];

export function Revelacao({ nome, mapa, capitulo }: { nome: string; mapa: Mapa; capitulo: Capitulo }) {
  const calmo = useReducedMotion();
  const asc = mapa.asc === null ? null : signoDe(mapa.asc);
  const linhas: [string, string, string, string?][] = [
    [GLIFO_CORPO.sol, "Sol", grauESigno(mapa.corpos.sol.grau, mapa.corpos.sol.signo)],
    [GLIFO_CORPO.lua, "Lua", grauESigno(mapa.corpos.lua.grau, mapa.corpos.lua.signo)],
    asc ? [GLIFO_SIGNO[asc.signo], "Ascendente", grauESigno(asc.grau, asc.signo)] : ["—", "Ascendente", "precisa da hora"],
    ["☊", "Nodo Norte", grauESigno(mapa.nodoNorte.grau, mapa.nodoNorte.signo), mapa.nodoNorte.casa ? `casa ${mapa.nodoNorte.casa}` : undefined],
  ];
  const aparece = (i: number) =>
    calmo ? {} : { initial: { opacity: 0, y: 12 }, animate: { opacity: 1, y: 0 }, transition: { delay: 0.5 + i * 0.45, duration: 0.9 } };

  return (
    <>
      <Etapa n={5} titulo={`${nome}, eis o seu Selo`}>
        O céu da hora em que você chegou. É por ele que a Escola passa a falar com você.
      </Etapa>
      <Painel>
        <ul className="divide-y divide-bronze/25">
          {linhas.map(([glifo, rotulo, valor, sub], i) => (
            <motion.li key={rotulo} {...aparece(i)} className="flex items-baseline gap-4 py-3.5">
              <span aria-hidden className="w-7 text-center text-2xl text-ouro">{glifo}</span>
              <span className="font-titulo text-[0.95rem] tracking-[0.06em] whitespace-nowrap text-bronze">{rotulo}</span>
              <span className="ml-auto text-right font-leitura text-xl text-pergaminho">
                {valor}
                {sub && <span className="block text-[0.95rem] text-cinza">{sub}</span>}
              </span>
            </motion.li>
          ))}
        </ul>
        <motion.div {...aparece(linhas.length)} className="mt-6 border-t border-ouro/30 pt-6 text-center">
          <p className="font-titulo text-sm tracking-[0.2em] text-brasa">CAPÍTULO {capitulo.n}</p>
          <p className="mt-1 font-titulo text-[1.6rem] tracking-[0.04em] text-ouro">{capitulo.nome}</p>
          <p className="mx-auto mt-2 max-w-[40ch] font-leitura text-lg text-pergaminho/85 italic">{capitulo.tema}</p>
          <p className="mt-4 text-sm text-cinza">
            Raio dominante {mapa.raios.dominante} · Personalidade {mapa.raios.personalidade}
            {mapa.raios.alma !== null ? ` · Alma ${mapa.raios.alma}` : ""}
          </p>
        </motion.div>
      </Painel>
      <motion.div {...aparece(linhas.length + 1)} className="mt-10 text-center">
        <BotaoLink href="/templo">Entrar no Templo</BotaoLink>
      </motion.div>
    </>
  );
}
