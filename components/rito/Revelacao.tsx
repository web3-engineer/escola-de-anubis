"use client";

import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { Cartao } from "@/components/rito/Cartao";
import { FiguraTracos, useMenosMovimento } from "@/components/rito/FiguraTracos";
import { ViagemDoSelo } from "@/components/rito/ViagemDoSelo";
import type { Mapa } from "@/lib/astro/tipos";
import { MARCO } from "@/lib/rito/cena";
import { desfazerCartao } from "@/lib/rito/portal";
import type { Revelado } from "@/lib/rito/revelacoes";
import type { Viagem } from "@/lib/ceu/viagem";
import { soar } from "@/lib/som/efeitos";
import { ceuDoMapa, FASES_CEU } from "@/lib/tracos/figuras";

/**
 * Chega-se aqui com o céu do nascimento ainda na tela: ele se recolhe neste cartão. A pessoa confirma e o Selo se revela no céu, uma parte por toque (ver ViagemDoSelo). No fim, o Selo inteiro, no cartão.
 * Quem pede menos movimento vê as mesmas partes em cartões, com o céu acendendo acima deles.
 * `proximo` é para onde o rito segue (frase de recuperação ou instalar o app).
 */
export function Revelacao({ nome, mapa, revelacoes, viagem, proximo }: { nome: string; mapa: Mapa; revelacoes: Revelado[]; viagem: Viagem; proximo: { href: string; rotulo: string } }) {
  const router = useRouter();
  const [passo, setPasso] = useState(0); // 0: antes de revelar; 1..n: cada momento; n+1: o Selo inteiro
  const [indo, setIndo] = useState(false);
  const calmo = useMenosMovimento();
  const [viajando, setViajando] = useState(false);
  useEffect(() => {
    if (!calmo) void import("@/lib/ceu/viagem").catch(() => {});
  }, [calmo]);
  const ceu = useMemo(
    () => ceuDoMapa({ sol: mapa.corpos.sol.lon, lua: mapa.corpos.lua.lon, asc: mapa.asc, nodo: mapa.nodoNorte.lon, raio: mapa.raios.dominante }),
    [mapa],
  );
  const momento = revelacoes[passo - 1];
  const inteiro = passo > revelacoes.length;
  const fase = inteiro ? FASES_CEU : passo === 0 ? 0 : momento!.fase;
  const acesos = useMemo(() => ceu.fases.map((f) => f <= fase), [ceu, fase]);
  const noCeu = viajando && !calmo;
  const seguir = () => setPasso(passo + 1); // alvo fixo: um toque duplo no cartão que sai não pula uma revelação

  return (
    <div className="space-y-5">
      {noCeu && <ViagemDoSelo nome={nome} revelacoes={revelacoes} viagem={viagem} aoFim={() => setPasso(revelacoes.length + 1)} aoSair={() => setViajando(false)} />}
      <div className={noCeu && !inteiro ? "invisible" : undefined}>
        <FiguraTracos tracos={ceu.tracos} acesos={acesos} fechada={inteiro} tamanho={ceu.tamanho} solta />
      </div>
      <div>
        {noCeu && !inteiro ? null : passo === 0 ? (
          <Cartao chave="antes" titulo={`${nome}, este é o céu da sua chegada`} ajuda="Agora ele se revela, uma parte por vez. Vá no seu tempo." acesas={MARCO.selo} rotulo="Revelar meu Selo" aoSeguir={() => {
              soar("portal");
              if (calmo) return seguir();
              desfazerCartao(document.querySelector("main .rito-cartao"));
              setViajando(true);
            }} />
        ) : momento ? (
          <Cartao
            chave={momento.chave}
            sobre={
              <>
                <p aria-hidden className="text-[3rem] leading-none text-ouro">{momento.glifo}</p>
                <p className="mt-4 mb-1 font-leitura text-lg text-bronze italic">{momento.rotulo}</p>
              </>
            }
            titulo={momento.valor}
            acesas={MARCO.selo}
            rotulo={passo === revelacoes.length ? "Ver o meu Selo" : "Revelar o próximo"}
            aoSeguir={seguir}
          >
            {momento.detalhe && <p className="-mt-4 text-center text-[0.95rem] text-cinza">{momento.detalhe}</p>}
            {momento.texto && <p className="mt-5 text-center font-leitura text-xl leading-snug text-pergaminho">{momento.texto}</p>}
          </Cartao>
        ) : (
          <Cartao
            chave="selo"
            titulo={`${nome}, eis o seu Selo`}
            ajuda="É por ele que a Escola passa a falar com você. Ele fica guardado em Meu Mapa Astral, com a leitura completa."
            acesas={MARCO.selo}
            ocupado={indo}
            rotulo={proximo.rotulo}
            aoSeguir={() => {
              setIndo(true);
              router.push(proximo.href);
            }}
          >
            <ul className="divide-y divide-bronze/25">
              {revelacoes.map((r) => (
                <li key={r.chave} className="flex items-center gap-4 py-3">
                  <span aria-hidden className="w-7 text-center text-2xl text-ouro">{r.glifo}</span>
                  <span className="min-w-0">
                    <span className="block text-[0.95rem] text-cinza">{r.rotulo}</span>
                    <span className="block font-leitura text-xl leading-tight text-pergaminho">{r.valor}</span>
                  </span>
                </li>
              ))}
            </ul>
          </Cartao>
        )}
      </div>
    </div>
  );
}
