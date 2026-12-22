"use client";

import { AnimatePresence, motion } from "motion/react";
import { useCallback, useEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type ReactNode } from "react";
import { useMenosMovimento } from "@/components/rito/FiguraTracos";
import { Botao } from "@/components/ui/Botao";
import { caminhoAceso, CAMINHOS, SEFIROT, sefira } from "@/lib/arvore/arvore";
import { Energia, enquadrar, passoDaSubida, type Camera } from "@/lib/arvore/energia";
import { GLIFO_CORPO } from "@/lib/astro/nomes";

const R = 22;

/** Uma esfera acesa e a sua leitura, em momentos que aparecem um de cada vez. */
export type Esfera = { n: number; rotulo: string; titulo: string; momentos: ReactNode[] };

type Props = {
  /** Na ordem em que se acendem, de Malkhut para cima. */
  acesas: number[];
  /** Os caminhos dos signos da pessoa: levam mais energia. */
  meus: number[];
  /** Na ordem de leitura: a luz mais nova primeiro. */
  esferas: Esfera[];
  /** Quando cada esfera apagada se acende ("porta IV, O Renascimento"). Só o quando: o nome dela não chega aqui. */
  quando: Record<number, string>;
  /** As esferas da próxima porta, que já palpitam. */
  proximas: number[];
};

/**
 * A Árvore viva: acende-se de baixo para cima, a energia corre pelos caminhos, a câmera chega perto da esfera escolhida
 * e a leitura vem em momentos. Com menos movimento, tudo aparece pronto e as trocas são secas.
 */
export function ArvoreViva({ acesas, meus, esferas, quando, proximas }: Props) {
  const calmo = useMenosMovimento();
  const [foco, setFoco] = useState<number | null>(null);
  const [passo, setPasso] = useState(0);
  const [apagada, setApagada] = useState<number | null>(null);
  const [pronta, setPronta] = useState(false);
  const [chegou, setChegou] = useState(false); // já esteve numa esfera: daí em diante a Árvore inteira convida a tocar
  const caixa = useRef<HTMLDivElement>(null);
  const grupo = useRef<SVGGElement>(null);
  const tela = useRef<HTMLCanvasElement>(null);
  const energia = useRef<Energia | null>(null);
  const focoAtual = useRef<number | null>(null);
  const tocou = useRef(false);
  const espera = passoDaSubida(acesas.length);

  const focar = useCallback((n: number | null) => {
    const antes = focoAtual.current;
    focoAtual.current = n;
    if (n !== null && antes !== n) energia.current?.lancar(antes, n);
    setFoco(n);
    setChegou(true);
    setPasso(0);
    setApagada(null);
  }, []);

  // A câmera e a energia, num laço só: o SVG e o canvas andam juntos.
  useEffect(() => {
    const div = caixa.current;
    const canvas = tela.current;
    const c = canvas?.getContext("2d");
    if (!div || !canvas || !c) return;
    let w = 0;
    let h = 0;
    let cam: Camera | null = null;
    let mira = "";
    const mirar = () => {
      const nova = `translate(${w / 2} ${h / 2}) scale(${cam!.z.toFixed(3)}) translate(${(-cam!.x).toFixed(2)} ${(-cam!.y).toFixed(2)})`;
      // Câmera parada: o navegador não precisa redesenhar as esferas e as letras.
      if (nova !== mira) grupo.current?.setAttribute("transform", (mira = nova));
    };
    const medir = () => {
      w = div.clientWidth;
      h = div.clientHeight;
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      c.setTransform(dpr, 0, 0, dpr, 0, 0);
      if (!cam || calmo) {
        cam = enquadrar(w, h, focoAtual.current);
        mirar();
      }
    };
    medir();
    const tamanho = new ResizeObserver(medir);
    tamanho.observe(div);
    if (calmo) return () => tamanho.disconnect();

    const e = new Energia(acesas, meus);
    energia.current = e;
    e.lancar(null, acesas[0]!, 0.7);
    const tema = new MutationObserver(() => e.lerTema());
    tema.observe(document.documentElement, { attributes: true, attributeFilter: ["data-tema"] });
    let quadro = 0;
    let anterior: number | undefined;
    let subida = 1;
    let relogio = 0;
    let visivel = true;
    const passar = (t: number) => {
      const dt = Math.min(0.05, (t - (anterior ?? t)) / 1000);
      anterior = t;
      relogio += dt;
      // Ao abrir, um cometa leva o fogo de cada esfera à seguinte e chega na hora em que ela acende.
      if (subida < acesas.length && relogio >= (subida - 1) * espera) {
        e.lancar(acesas[subida - 1]!, acesas[subida]!, espera);
        subida++;
      }
      const alvo = enquadrar(w, h, focoAtual.current);
      const k = 1 - Math.exp(-dt * 3.2);
      cam = { x: cam!.x + (alvo.x - cam!.x) * k, y: cam!.y + (alvo.y - cam!.y) * k, z: cam!.z + (alvo.z - cam!.z) * k };
      mirar();
      e.quadro(c, w, h, dt, cam, focoAtual.current);
      if (visivel) quadro = requestAnimationFrame(passar);
    };
    // Fora da tela, nada se desenha: não gasta bateria à toa.
    const vista = new IntersectionObserver(([o]) => {
      const agora = o!.isIntersecting;
      if (agora && !visivel) {
        anterior = undefined;
        quadro = requestAnimationFrame(passar);
      }
      visivel = agora;
    });
    vista.observe(div);
    quadro = requestAnimationFrame(passar);
    return () => {
      cancelAnimationFrame(quadro);
      vista.disconnect();
      tamanho.disconnect();
      tema.disconnect();
      energia.current = null;
    };
  }, [acesas, meus, calmo, espera]);

  // Acesa a Árvore, a câmera desce sozinha até a luz mais nova, se a pessoa ainda não escolheu nenhuma.
  useEffect(() => {
    const abre = setTimeout(() => setPronta(true), 60);
    const chega = setTimeout(() => !tocou.current && focar(esferas[0]!.n), calmo ? 60 : (acesas.length * espera + 1.7) * 1000);
    return () => {
      clearTimeout(abre);
      clearTimeout(chega);
    };
  }, [acesas, esferas, calmo, espera, focar]);

  const escolher = (n: number | null) => {
    tocou.current = true;
    focar(n);
    voltar();
  };
  // Se a pessoa rolou a página para ler, a Árvore volta à vista a cada passo.
  const voltar = () => {
    if ((caixa.current?.getBoundingClientRect().top ?? 0) < 0) caixa.current?.scrollIntoView({ behavior: calmo ? "auto" : "smooth", block: "start" });
  };
  const irAo = (m: number) => {
    setPasso(m);
    voltar();
  };
  const tocarEsfera = (n: number) => {
    if (acesas.includes(n)) return escolher(n);
    tocou.current = true;
    focar(null);
    setApagada(n);
  };

  const i = esferas.findIndex((x) => x.n === foco);
  const esfera = i >= 0 ? esferas[i]! : null;
  const ultimo = !!esfera && passo === esfera.momentos.length - 1;
  const seguinte = esferas[i + 1];
  const recorte = { paintOrder: "stroke", stroke: "var(--color-noite)", strokeWidth: 5, strokeLinejoin: "round" } as const;
  const atraso = (n: number, mais = 0) => ({ "--espera": `${acesas.indexOf(n) * espera + mais}s` }) as CSSProperties;

  return (
    <div>
      <div ref={caixa} data-pronta={pronta} className={`arvore-cena relative -mx-5 scroll-mt-28 overflow-hidden md:mx-0 md:scroll-mt-16 ${esfera ? "h-[20rem] md:h-[24rem]" : "h-[min(70svh,40rem)]"}`}>
        <canvas ref={tela} aria-hidden className="pointer-events-none absolute inset-0 h-full w-full" />
        <svg role="group" aria-label={`Árvore da Vida: ${acesas.length} de 10 esferas acesas.`} className="absolute inset-0 h-full w-full text-ouro">
          <g ref={grupo}>
            {CAMINHOS.map((c) => {
              // Desenhado da ponta de baixo para a de cima, como a luz sobe.
              const a = sefira(c.para);
              const b = sefira(c.de);
              const aceso = caminhoAceso(c, acesas);
              const meu = aceso && meus.includes(c.n);
              return (
                <g key={c.n}>
                  <line x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke="currentColor" strokeOpacity={0.12} />
                  {aceso && <line className="arvore-traco" style={atraso(Math.min(c.de, c.para), 0.1)} pathLength={1} x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke={meu ? "var(--color-brasa)" : "currentColor"} strokeOpacity={meu ? 0.95 : 0.5} strokeWidth={meu ? 2 : 1} />}
                </g>
              );
            })}
            {CAMINHOS.filter((c) => caminhoAceso(c, acesas)).map((c) => {
              const a = sefira(c.de);
              const b = sefira(c.para);
              const t = c.rotulo ?? 0.5;
              const meu = meus.includes(c.n);
              return (
                <text key={c.n} className="arvore-luz" style={atraso(Math.min(c.de, c.para), 0.6)} x={a.x + (b.x - a.x) * t} y={a.y + (b.y - a.y) * t} textAnchor="middle" dominantBaseline="central" fontSize={meu ? 17 : 13} fill={meu ? "var(--color-ouro)" : "var(--color-cinza)"} {...recorte}>
                  <title>{`${c.nome}, caminho ${c.n}`}</title>
                  {c.letra}
                </text>
              );
            })}
            {SEFIROT.map((s) => {
              const acesa = acesas.includes(s.n);
              return (
                <g
                  key={s.n}
                  role="button"
                  tabIndex={0}
                  aria-label={acesa ? `${s.nome}, ${s.sentido}` : "Esfera ainda apagada"}
                  aria-pressed={acesa ? foco === s.n : undefined}
                  className="arvore-esfera cursor-pointer"
                  onClick={() => tocarEsfera(s.n)}
                  onKeyDown={(ev: KeyboardEvent) => {
                    if (ev.key !== "Enter" && ev.key !== " ") return;
                    ev.preventDefault();
                    tocarEsfera(s.n);
                  }}
                >
                  <circle cx={s.x} cy={s.y} r={R} fill="var(--color-noite)" fillOpacity={0.75} stroke="currentColor" strokeOpacity={0.24} strokeDasharray="2 4" className={proximas.includes(s.n) ? "arvore-proxima" : undefined} />
                  {acesa && (
                    <g className="arvore-luz" style={atraso(s.n)}>
                      <circle className="arvore-onda" style={atraso(s.n)} cx={s.x} cy={s.y} r={R} fill="none" stroke="var(--color-ouro)" />
                      <circle cx={s.x} cy={s.y} r={R} fill="var(--color-carvao)" stroke="currentColor" strokeWidth={foco === s.n ? 2.2 : 1.4} />
                      {s.n === 10 ? (
                        // O sinal da Terra vai desenhado: poucas fontes o têm.
                        <path d={`M${s.x - 8} ${s.y}a8 8 0 1 0 16 0a8 8 0 1 0 -16 0M${s.x - 8} ${s.y}h16M${s.x} ${s.y - 8}v16`} fill="none" stroke="var(--color-pergaminho)" strokeWidth={1.4} />
                      ) : (
                        <text x={s.x} y={s.y} textAnchor="middle" dominantBaseline="central" fontSize={19} fill="var(--color-pergaminho)">{s.planeta ? GLIFO_CORPO[s.planeta] : "✶"}</text>
                      )}
                      <text x={s.x} y={s.y + R + 15} textAnchor="middle" fontSize={12} className="font-titulo" fill="var(--color-ouro)" {...recorte}>{s.nome}</text>
                    </g>
                  )}
                </g>
              );
            })}
          </g>
        </svg>
      </div>

      <div className="min-h-[24rem] pt-6">
        {esfera ? (
          <section aria-label={`${esfera.titulo}: ${esfera.rotulo}`}>
            <div aria-live="polite">
              <Troca chave={String(esfera.n)} calmo={calmo}>
                <p className="text-center font-titulo text-[0.78rem] tracking-[0.22em] text-brasa uppercase">{esfera.rotulo}</p>
                <h2 className="mt-1 text-center font-titulo text-[1.5rem] tracking-[0.03em] text-ouro">{esfera.titulo}</h2>
              </Troca>
              <Troca chave={`${esfera.n}-${passo}`} calmo={calmo}>
                <div className="arvore-momento mx-auto mt-5 max-w-xl space-y-4 font-leitura text-[1.22rem] leading-relaxed text-pergaminho/95">{esfera.momentos[passo]}</div>
              </Troca>
            </div>
            <div className="mt-8 flex flex-col items-center gap-4">
              <Botao variante="sutil" type="button" onClick={() => (ultimo ? escolher(seguinte?.n ?? null) : irAo(passo + 1))}>
                {!ultimo ? "Continuar" : seguinte ? `Seguir a luz até ${sefira(seguinte.n).nome}` : "Ver a Árvore inteira"}
              </Botao>
              {esfera.momentos.length > 1 && (
                <div className="flex">
                  {esfera.momentos.map((_, m) => (
                    <button key={m} type="button" aria-label={`Momento ${m + 1} de ${esfera.momentos.length}`} aria-current={m === passo ? "step" : undefined} onClick={() => irAo(m)} className="flex h-8 w-8 items-center justify-center">
                      <span className={`h-1.5 rounded-full transition-all duration-500 ${m === passo ? "w-5 bg-ouro" : "w-1.5 bg-bronze/45"}`} />
                    </button>
                  ))}
                </div>
              )}
              {!(ultimo && !seguinte) && <button type="button" onClick={() => escolher(null)} className="py-1 text-sm text-cinza hover:text-pergaminho">Ver a Árvore inteira</button>}
            </div>
          </section>
        ) : (
          <Troca chave={`fora-${apagada ?? ""}`} calmo={calmo}>
            <p aria-live="polite" className="text-center font-leitura text-lg text-pergaminho/95 italic">
              {apagada ? `Esta luz espera por você na ${quando[apagada]}.` : chegou ? "Toque numa esfera acesa para ouvir o que ela diz." : "\u00a0"}
            </p>
          </Troca>
        )}
      </div>
    </div>
  );
}

const MOVIMENTO = { initial: { opacity: 0 }, animate: { opacity: 1 }, exit: { opacity: 0 }, transition: { duration: 0.5, ease: "easeInOut" as const } };

/** O que sai se apaga devagar; só então o novo surge. */
function Troca({ chave, calmo, children }: { chave: string; calmo: boolean; children: ReactNode }) {
  if (calmo) return <div key={chave}>{children}</div>;
  return (
    <AnimatePresence mode="wait">
      <motion.div key={chave} {...MOVIMENTO}>{children}</motion.div>
    </AnimatePresence>
  );
}
