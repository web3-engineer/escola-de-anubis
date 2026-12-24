"use client";

import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from "react";
import { createPortal } from "react-dom";
import { usePalco } from "@/components/rito/usePalco";
import type { Viagem, Voo } from "@/lib/ceu/viagem";
import { marcarCeuVisto } from "@/lib/ceu/visto";
import { abrirMundo, fecharMundo } from "@/lib/rito/portal";
import { soarEnergia } from "@/lib/som/energia";
import type { Revelado } from "@/lib/rito/revelacoes";

/** Quanto a fala leva para se desfazer (o mesmo de .selo-fala em globals.css). */
export const SOME = 450;
const quando = (s: number) => ({ "--vez": `${s}s` }) as CSSProperties;

/**
 * O Selo revelado no céu, uma parte por vez: a câmera voa até ela, ela se anima e se explica, e só segue quando a pessoa toca.
 * Chega-se a ele pelo portal; no fim, tudo se liga num desenho só e o céu se recolhe para formar o cartão.
 * `aoFim` avisa que o cartão já pode estar embaixo; `aoSair`, que o céu se foi.
 */
export function ViagemDoSelo({ nome, revelacoes, viagem, aoFim, aoSair }: { nome: string; revelacoes: Revelado[]; viagem: Viagem; aoFim: () => void; aoSair: () => void }) {
  const cena = useRef<HTMLDivElement>(null);
  const fundo = useRef<HTMLCanvasElement>(null);
  const tracos = useRef<HTMLCanvasElement>(null);
  const titulo = useRef<HTMLHeadingElement>(null);
  const voo = useRef<Voo>(undefined);
  const [i, setI] = useState(0);
  const [pousou, setPousou] = useState(-1);
  const [saindo, setSaindo] = useState(false);
  const r = revelacoes[i];

  const [sumindo, setSumindo] = useState(false);
  const espera = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(espera.current), []);

  usePalco(!saindo, cena);

  useLayoutEffect(() => {
    let vivo = true;
    const abre = Date.now() + abrirMundo(cena.current!) * 1000;
    const fim = () => vivo && setSaindo(true);
    import("@/lib/ceu/viagem")
      .then(({ iniciarViagem }) => {
        if (vivo) voo.current = iniciarViagem({ fundo: fundo.current!, tracos: tracos.current!, viagem, atraso: Math.max(0, (abre - Date.now()) / 1000), aoPousar: (n) => vivo && setPousou(n), aoFim: fim, soar: soarEnergia });
      })
      .catch(fim); // sem a cena, o Selo aparece inteiro no cartão
    return () => {
      vivo = false;
      voo.current?.parar();
    };
  }, [viagem]);

  useEffect(() => {
    if (pousou === i) titulo.current?.focus({ preventScroll: true });
  }, [pousou, i]);

  const sair = useRef({ aoFim, aoSair });
  useEffect(() => {
    sair.current = { aoFim, aoSair };
  });
  useEffect(() => {
    if (!saindo) return;
    sair.current.aoFim();
    marcarCeuVisto(Date.now() + 6 * 3_600_000); // quem acabou de ver o próprio céu não vê outro ao entrar no app
    return fecharMundo(cena.current!, () => document.querySelector<HTMLElement>("main .rito-cartao"), () => sair.current.aoSair());
  }, [saindo]);

  const seguir = () => {
    if (pousou !== i || sumindo) return; // um toque duplo não pula uma parte
    voo.current?.ir(i + 1);
    setSumindo(true);
    espera.current = setTimeout(() => {
      setSumindo(false);
      setI(i + 1);
    }, SOME);
  };

  return createPortal(
    <div ref={cena} tabIndex={-1} role="dialog" aria-modal="true" aria-label="A revelação do seu Selo" data-saindo={saindo} className="ceu-cena fixed inset-0 z-[100] overflow-hidden">
      <canvas ref={fundo} aria-hidden className="absolute inset-0 h-full w-full" />
      <canvas ref={tracos} aria-hidden className="absolute inset-0 h-full w-full" />
      {r ? (
        pousou === i && (
          <div key={r.chave} data-sumindo={sumindo} className="selo-fala absolute inset-x-0 bottom-0 max-h-[62dvh] overflow-y-auto px-6 pt-14 pb-[max(3rem,calc(env(safe-area-inset-bottom)+2rem))] [@media(max-height:700px)]:pt-10 [@media(max-height:700px)]:pb-[max(1.25rem,env(safe-area-inset-bottom))] text-center">
            <div className="mx-auto max-w-md">
              <p className="brota font-leitura text-lg italic">{r.rotulo}</p>
              <h1 ref={titulo} tabIndex={-1} className="brota mt-1 font-titulo text-[1.9rem] leading-tight [@media(max-height:700px)]:text-[1.65rem] tracking-[0.04em] text-balance outline-none!" style={quando(0.25)}>{r.valor}</h1>
              {r.detalhe && <p className="brota mt-2 text-[0.95rem]" style={quando(0.6)}>{r.detalhe}</p>}
              {r.texto && <p className="brota mt-4 font-leitura text-xl leading-snug [@media(max-height:700px)]:mt-3 [@media(max-height:700px)]:text-lg text-pretty" style={quando(1)}>{r.texto}</p>}
              <div className="brota pt-6 [@media(max-height:700px)]:pt-4" style={quando(1.6)}>
                <button type="button" onClick={seguir} className="ceu-botao">{i === revelacoes.length - 1 ? "Ver o meu Selo" : "Revelar o próximo"}</button>
              </div>
            </div>
          </div>
        )
      ) : (
        <div className="absolute inset-x-6 bottom-[max(2rem,5dvh)] text-center">
          <p className="selo-eis brota font-titulo text-[1.6rem] leading-tight tracking-[0.04em] text-balance" style={quando(4.3)}>{nome}, eis o seu Selo</p>
          <ul className="selo-partes mx-auto mt-4 flex max-w-md flex-wrap justify-center gap-x-5 gap-y-1.5 md:max-w-3xl">
            {revelacoes.map((x, n) => (
              <li key={x.chave} className="brota flex items-center gap-2 font-leitura text-lg" style={quando(5.3 + n * 0.45)}>
                <span aria-hidden>{x.glifo}</span>
                <span className="sr-only">{x.rotulo}: </span>
                {x.valor}
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>,
    document.body,
  );
}
