"use client";

import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type FormEvent, type ReactNode } from "react";
import { useMenosMovimento } from "@/components/rito/FiguraTracos";
import { Erro } from "@/components/ui/Campo";
import { acender } from "@/lib/rito/cena";
import { GLIFOS } from "@/lib/rito/glifos";
import { preencher, type Camada } from "@/lib/rito/mandala";
import { soar } from "@/lib/som/efeitos";

/** O que um totem já selado mostra, no centro, embaixo da engrenagem. */
export type Selado = { rotulo: string; valor: string };
/** O totem de baixo, já atravessado. */
export const PORTA: Selado = { rotulo: "A porta", valor: "Aberta" };
type Props = {
  /** Em qual dos quatro totens a pessoa está (0 é o de baixo). */
  lugar: number;
  /** A pergunta de agora e a ordem dela no rito: cada avanço destrava mais uma volta das engrenagens. */
  etapa: string;
  ordem: number;
  /** As respostas dos totens que já ficaram para baixo e, com `fechando`, também a deste. */
  selados: (Selado | undefined)[];
  titulo: string;
  /** Resposta anterior deste mesmo totem (o nome, enquanto se cria a senha). */
  topo?: string;
  ajuda?: ReactNode;
  children: ReactNode;
  erro?: string;
  acesas: number;
  desenho: [camada: Camada, fracao: number];
  ocupado?: boolean;
  /** Tudo respondido: todos se acendem antes de o portal se abrir. */
  fechando?: boolean;
  rotulo?: string;
  aoSeguir: () => void;
  aoVoltar?: () => void;
  /** Veio de outra página do rito com o totem de baixo recém-selado: mostra a subida ao chegar. */
  chega?: boolean;
  /** O primeiro totem do rito: as engrenagens nascem da luz que o Olho de Hórus deixou e se montam na frente da pessoa. */
  nasce?: boolean;
};

const TOTENS = [0, 1, 2, 3] as const;
/** Milissegundos até a última engrenagem assentar e a placa se mostrar (as mesmas contas em globals.css). */
const MONTAR = 2900;
/** O símbolo gravado em cada totem: Anúbis, que guarda a porta; a vida, o dia e o céu. */
const SIMBOLO = ["chacal", "ankh", "sol", "olho de Hórus"].map((n) => (GLIFOS.find((g) => g.nome === n) ?? GLIFOS[0]!).d);

/**
 * As perguntas do rito em quatro totens dourados, redondos como o portal do Oráculo, presos por cabos que atravessam a tela.
 * Confirmar destrava as engrenagens; quando o totem se completa ele fica para baixo, com a resposta gravada, e a pessoa sobe
 * para o seguinte. Enter segue.
 */
export function Totens(p: Props) {
  const calmo = useMenosMovimento();
  const [subindo, setSubindo] = useState(!!p.chega);
  const chegando = subindo && !calmo;
  useEffect(() => {
    const t = setTimeout(() => setSubindo(false), 450);
    return () => clearTimeout(t);
  }, []);
  const [montando, setMontando] = useState(!!p.nasce);
  const [primeira] = useState(p.etapa);
  // Quem responde antes de a máquina acabar de se montar não a vê se montar de novo ao voltar.
  if (montando && p.etapa !== primeira) setMontando(false);
  const nascendo = montando && !calmo;
  const montou = useRef(false);
  const ref = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!nascendo || !el) return;
    // A engrenagem maior cresce de onde estava o Olho: o centro exato da tela, que não é o do totem.
    const q = el.querySelector(".totem[data-ativo=true]")!.getBoundingClientRect();
    el.style.setProperty("--do-olho", `${window.innerHeight / 2 - (q.top + q.height / 2)}px`);
  }, [nascendo]);
  useEffect(() => {
    if (!nascendo) return;
    if (!montou.current) soar("monta");
    montou.current = true;
    const t = setTimeout(() => setMontando(false), MONTAR);
    return () => clearTimeout(t);
  }, [nascendo]);
  const lugar = chegando ? p.lugar - 1 : p.lugar;
  const volta = chegando ? p.ordem - 1 : p.ordem;
  const [camada, fracao] = p.desenho;
  useEffect(() => acender(p.acesas), [p.acesas]);
  useEffect(() => preencher(camada, fracao), [camada, fracao]);

  const antes = useRef({ lugar, volta });
  useEffect(() => {
    const a = antes.current;
    antes.current = { lugar, volta };
    if (volta === a.volta) return;
    soar(volta < a.volta ? "solta" : lugar > a.lugar ? "sobe" : "encaixe");
  }, [lugar, volta]);
  useEffect(() => {
    if (p.erro) soar("nega");
  }, [p.erro]);

  return (
    <div ref={ref} className="totens" data-nasce={nascendo} style={{ "--lugar": lugar } as CSSProperties} data-fechando={!!p.fechando}>
      <svg aria-hidden="true" width="0" height="0" className="absolute">
        <linearGradient id="ouro-gasto" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#7a571f" />
          <stop offset=".3" stopColor="#f3dca0" />
          <stop offset=".55" stopColor="#b98a3e" />
          <stop offset=".8" stopColor="#ecd08c" />
          <stop offset="1" stopColor="#6d4c1b" />
        </linearGradient>
      </svg>
      <div aria-hidden="true" className="totens-poeira" />
      <div aria-hidden="true" className="totens-cabos">
        {[14, 21, 50, 79, 86].map((x, n) => (
          <i key={x} style={{ left: `${x}%`, "--n": n } as CSSProperties}>
            <b key={volta} />
          </i>
        ))}
      </div>
      {TOTENS.map((i) => {
        const selado = i < lugar || (i === lugar && p.fechando && !calmo) || (chegando && i === lugar) ? p.selados[i] : undefined;
        const estado = selado ? "selado" : i === lugar ? "ativo" : "trancado";
        return (
          <div key={i} className="totem" data-estado={estado} data-ativo={i === lugar} data-ocupado={i === lugar && !!p.ocupado && !p.fechando} style={{ "--i": i } as CSSProperties}>
            <Moldura volta={volta} />
            {estado === "ativo" ? (
              <Pergunta key={p.etapa} {...p} />
            ) : (
              <div className="totem-face" aria-hidden={!selado}>
                <Simbolo lugar={i} />
                {selado && (
                  <p className="totem-selado">
                    <span>{selado.rotulo}</span> <strong>{selado.valor}</strong>
                  </p>
                )}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}

function Pergunta({ titulo, topo, ajuda, children, erro, ocupado, rotulo = "Continuar", aoSeguir, aoVoltar }: Props) {
  const ref = useRef<HTMLFormElement>(null);
  // No computador o campo já vem pronto para escrever. No celular o teclado taparia a subida: ali o foco vai para a pergunta.
  useEffect(() => {
    const form = ref.current;
    const toque = window.matchMedia("(pointer: coarse)").matches;
    ((!toque && form?.querySelector<HTMLElement>("[data-foco]")) || form?.querySelector<HTMLElement>("h1"))?.focus({ preventScroll: true });
  }, []);
  return (
    <form
      ref={ref}
      noValidate
      className="totem-form"
      onSubmit={(e: FormEvent) => {
        e.preventDefault();
        if (!ocupado) aoSeguir();
      }}
    >
      <div className="totem-dentro">
        {topo && <p className="totem-topo">{topo}</p>}
        <h1 tabIndex={-1}>{titulo}</h1>
        {children}
      </div>
      <button type="submit" disabled={ocupado} className="totem-placa">{rotulo}</button>
      {(erro || ajuda || aoVoltar) && (
        <div className="totem-pe">
          {erro ? <Erro>{erro}</Erro> : ajuda && <p>{ajuda}</p>}
          {aoVoltar && (
            <button type="button" disabled={ocupado} onClick={aoVoltar}>
              Voltar
            </button>
          )}
        </div>
      )}
    </form>
  );
}

/** O contorno de uma engrenagem de `n` dentes, com um furo no meio. */
function engrenagem(n: number, r: number, dente: number, furo: number) {
  const passo = (Math.PI * 2) / n;
  const p = (raio: number, a: number) => `${(raio * Math.cos(a)).toFixed(2)} ${(raio * Math.sin(a)).toFixed(2)}`;
  const fora = Array.from({ length: n }, (_, i) => [[r - dente, -0.3], [r, -0.17], [r, 0.17], [r - dente, 0.3]].map(([raio, k]) => p(raio!, (i + k!) * passo)).join("L")).join("L");
  return `M${fora}ZM${furo} 0A${furo} ${furo} 0 1 0 ${-furo} 0A${furo} ${furo} 0 1 0 ${furo} 0Z`;
}
const DENTES = 60;
const ARO = engrenagem(DENTES, 107, 6, 97);
/** x, y, raio e número de dentes. Giram na proporção dos dentes, como engrenagens de verdade. */
const RODAS: [x: number, y: number, r: number, n: number][] = [
  [0, -104, 19, 14],
  [-28, -101, 11, 8],
  [28, -101, 11, 8],
  [-76, -84, 15, 11],
  [76, -84, 15, 11],
  [-94, -62, 9, 7],
  [94, -62, 9, 7],
  [-66, 90, 16, 12],
  [66, 90, 16, 12],
  [-88, 71, 10, 7],
  [88, 71, 10, 7],
];
const GRAVADOS = Array.from({ length: 28 }, (_, i) => ({ d: GLIFOS[(i * 5) % GLIFOS.length]!.d, a: (i * 360) / 28 }));

/** O símbolo de um totem, sozinho. */
export function Simbolo({ lugar }: { lugar: number }) {
  return <svg aria-hidden="true" viewBox="-60 -60 120 120" className="totem-simbolo"><path d={SIMBOLO[lugar]} /></svg>;
}

/** O aro dourado: dentes por fora, hieróglifos gravados, a linha de luz do portal por dentro e as engrenagens em volta. */
function Moldura({ volta }: { volta: number }) {
  return (
    <div aria-hidden="true" className="totem-moldura">
      <svg viewBox="-122 -122 244 244">
        <path className="totem-gira totem-ouro" style={{ transform: `rotate(${volta * 48}deg)` }} d={ARO} fillRule="evenodd" />
      </svg>
      <div className="totem-aro" />
      <div className="totem-janela" />
      <svg viewBox="-122 -122 244 244">
        <g className="totem-gira totem-gravados" style={{ transform: `rotate(${volta * -30}deg)` }}>
          {GRAVADOS.map((g) => (
            <path key={g.a} d={g.d} transform={`rotate(${g.a}) translate(0 -91.5) scale(.088)`} />
          ))}
        </g>
        {RODAS.map(([x, y, r, n], i) => (
          <g key={i} transform={`translate(${x} ${y})`}>
            <g className="totem-roda" style={{ "--x": x, "--y": y, "--n": i } as CSSProperties}>
              <g className="totem-gira" style={{ transform: `rotate(${(volta * 48 * DENTES * (i % 2 ? -1 : 1)) / n}deg)` }}>
                <circle r={r * 0.7} className="totem-fundo" />
                <path className="totem-ouro" d={engrenagem(n, r, r * 0.24, r * 0.46)} fillRule="evenodd" />
                <path className="totem-raio" d={`M${-r * 0.46} 0H${r * 0.46}M0 ${-r * 0.46}V${r * 0.46}`} />
              </g>
              <circle r={r * 0.2} className="totem-eixo" />
            </g>
          </g>
        ))}
      </svg>
    </div>
  );
}
