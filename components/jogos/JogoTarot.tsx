"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { cartaParaOJogo, COMECOU, DADOS_DO_JOGO, ESCOLHEU, OBJETO, PASTA_DO_JOGO, REVELADA } from "@/lib/jogos/tarot";
import { tocarNoMeio, toqueParaMouse } from "@/lib/jogos/toqueParaMouse";
import { criarColetor } from "@/lib/ritual/entropia";
import type { LeituraDoDia } from "@/lib/ritual/leitura";

type Unity = { Quit: () => Promise<void>; SendMessage: (objeto: string, metodo: string, valor?: string) => void };
type CriarUnity = (canvas: HTMLCanvasElement, config: Record<string, unknown>, progresso: (p: number) => void) => Promise<Unity>;
declare global {
  interface Window { createUnityInstance?: CriarUnity; tarotConfig?: { modo: "uma" } }
}

let carregador: Promise<CriarUnity> | null = null;
/** O carregador do Unity entra na página uma vez só. Se falhar (sem sinal), a próxima tentativa começa de novo. */
function carregarUnity(): Promise<CriarUnity> {
  carregador ??= new Promise<CriarUnity>((ok, erro) => {
    const s = document.createElement("script");
    s.src = `${PASTA_DO_JOGO}/jogo.loader.js`;
    s.onload = () => (window.createUnityInstance ? ok(window.createUnityInstance) : erro(new Error("carregador vazio")));
    s.onerror = () => { s.remove(); erro(new Error("sem conexão")); };
    document.head.append(s);
  }).catch((e) => { carregador = null; throw e; });
  return carregador;
}

const BOTAO = "min-h-11 rounded-full border border-[#e9b95c]/60 bg-[#05030f]/75 px-5 font-titulo text-sm tracking-[0.08em] text-[#e9b95c]";

/**
 * A mesa do ritual em tela cheia, no jogo em Unity. O baralho se embaralha sozinho ao abrir. Só quando a pessoa pega uma
 * carta do leque é que o sorteio é pedido (onCortar), para abrir sem querer não gastar a carta do dia; a que o banco devolve
 * (`sorteada`) é a que vira. Montar baixa e abre o jogo; desmontar encerra e devolve a memória.
 */
export function JogoTarot({ onCortar, sorteada, erro, falhas, onLer, onSair, onSemJogo, leitura, onOutra }: {
  onCortar: (entropia: string) => void;
  sorteada: LeituraDoDia | null;
  erro?: string;
  /** Quantas vezes o sorteio falhou: cada falha devolve o jogo ao baralho. */
  falhas: number;
  onLer: () => void;
  onSair: () => void;
  onSemJogo: () => void;
  leitura?: ReactNode;
  onOutra?: () => void;
}) {
  const palco = useRef<HTMLDivElement>(null);
  const cortar = useRef(onCortar);
  const falhasVistas = useRef(falhas);
  const palcoPronto = useRef<HTMLCanvasElement | null>(null);
  const [jogo, setJogo] = useState<Unity | null>(null);
  const [progresso, setProgresso] = useState(0);
  const [quebrou, setQuebrou] = useState(false);
  const [virou, setVirou] = useState(false);
  const [lendo, setLendo] = useState(false);
  const [mexendo, setMexendo] = useState(false);

  useEffect(() => { cortar.current = onCortar; }, [onCortar]);

  useEffect(() => {
    // O canvas nasce aqui, e não no JSX: o Unity não reaproveita um canvas que já encerrou.
    const canvas = document.createElement("canvas");
    canvas.id = "unity-canvas";
    canvas.tabIndex = 0;
    canvas.setAttribute("aria-label", "Baralho do ritual. Escolha uma carta.");
    canvas.style.cssText = "display:block;width:100%;height:100%;outline:0;touch-action:none;-webkit-tap-highlight-color:transparent";
    palco.current!.prepend(canvas);
    palcoPronto.current = canvas;

    let saiu = false;
    const soltarToque = toqueParaMouse(canvas);
    const coletor = criarColetor();
    const gesto = (e: PointerEvent) => coletor.registrar(e.clientX, e.clientY, e.timeStamp);
    const comecou = () => setMexendo(true);
    const escolheu = () => cortar.current(coletor.resultado());
    const revelada = () => setVirou(true);
    canvas.addEventListener("pointermove", gesto);
    canvas.addEventListener("pointerdown", gesto);
    window.addEventListener(COMECOU, comecou);
    window.addEventListener(ESCOLHEU, escolheu);
    window.addEventListener(REVELADA, revelada);
    const rolagem = document.documentElement.style.overflow;
    document.documentElement.style.overflow = "hidden";

    window.tarotConfig = { modo: "uma" };
    const abrindo = carregarUnity().then((criar) => {
      if (saiu) return null;
      return criar(
        canvas,
        {
          dataUrl: DADOS_DO_JOGO,
          frameworkUrl: `${PASTA_DO_JOGO}/jogo.framework.js.br`,
          codeUrl: `${PASTA_DO_JOGO}/jogo.wasm.br`,
          companyName: "Estudio",
          productName: "Tarot Cosmico",
          productVersion: "0.1.0",
          devicePixelRatio: Math.min(window.devicePixelRatio || 1, 2),
          showBanner: (m: string, tipo: string) => { if (tipo === "error" && !saiu) setQuebrou(true); else console.warn(m); },
        },
        (p) => { if (!saiu) setProgresso(p); },
      );
    });
    abrindo.then(
      (u) => { if (u && !saiu) { setJogo(u); canvas.focus(); } },
      (e) => { if (!saiu) { console.error("tarot:", e); setQuebrou(true); } },
    );

    return () => {
      saiu = true;
      soltarToque();
      window.removeEventListener(COMECOU, comecou);
      window.removeEventListener(ESCOLHEU, escolheu);
      window.removeEventListener(REVELADA, revelada);
      document.documentElement.style.overflow = rolagem;
      // Sair no meio do carregamento também encerra, assim que ele terminar.
      void abrindo.then((u) => u?.Quit()).catch(() => {}).finally(() => canvas.remove());
    };
  }, []);

  // Ao abrir, o baralho recebe o toque dele sem esperar a pessoa. Se o sorteio falhar depois, quem recomeça é ela.
  const abriu = useRef(false);
  useEffect(() => {
    if (!jogo || abriu.current) return;
    if (mexendo) { abriu.current = true; return; }
    const tocar = () => tocarNoMeio(palcoPronto.current!);
    tocar();
    const relogio = window.setInterval(tocar, 700);
    return () => window.clearInterval(relogio);
  }, [jogo, mexendo]);

  useEffect(() => { if (jogo && sorteada) jogo.SendMessage(OBJETO, "ReceberCarta", cartaParaOJogo(sorteada)); }, [jogo, sorteada]);
  useEffect(() => {
    if (!jogo || falhas === falhasVistas.current) return;
    falhasVistas.current = falhas;
    setMexendo(false);
    jogo.SendMessage(OBJETO, "Recomecar");
  }, [jogo, falhas]);

  return createPortal(
    <div role="dialog" aria-modal="true" aria-label="Ritual de hoje" className="fixed inset-0 z-[90] h-dvh bg-[#05030f] text-[#f4e6c4]">
      <div ref={palco} inert={lendo} className="absolute inset-0" />
      {(quebrou || !jogo) && (
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-5 bg-[radial-gradient(circle_at_50%_45%,#24145a,#0a0620_45%,#05030f_75%)] px-6 text-center">
          {quebrou ? (
            <>
              <p role="alert" className="max-w-sm font-leitura text-xl">A mesa não abriu neste aparelho. O ritual continua no baralho simples.</p>
              <button type="button" onClick={onSemJogo} className={BOTAO}>Usar o baralho simples</button>
            </>
          ) : (
            <>
              <p role="status" className="font-leitura text-xl italic">Alinhando as estrelas…</p>
              <div role="progressbar" aria-label="Carregando" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(progresso * 100)} className="h-0.5 w-48 bg-white/15">
                <div className="h-full bg-[#e9b95c] transition-[width] duration-300" style={{ width: `${progresso * 100}%` }} />
              </div>
              <button type="button" onClick={onSemJogo} className="min-h-11 px-4 text-sm text-[#f4e6c4]/75 underline-offset-4 hover:underline">Usar o baralho simples</button>
            </>
          )}
        </div>
      )}
      {erro && !sorteada && !quebrou && !mexendo && (
        <p role="alert" className="pointer-events-none absolute inset-x-4 bottom-[calc(5rem+env(safe-area-inset-bottom))] mx-auto max-w-md rounded-lg bg-[#05030f]/85 px-4 py-3 text-center font-leitura text-lg">{erro}</p>
      )}
      {virou && sorteada && !lendo && (
        <div className="pointer-events-none absolute inset-x-0 bottom-[calc(1.5rem+env(safe-area-inset-bottom))] flex justify-center">
          <button type="button" autoFocus onClick={() => leitura ? setLendo(true) : onLer()} className={`${BOTAO} pointer-events-auto`}>Revelar significado</button>
        </div>
      )}
      {lendo && leitura && (
        <section role="dialog" aria-modal="true" aria-label="Significado da carta" className="absolute inset-0 z-10 overflow-y-auto bg-[#05030f]/80 px-5 pb-10 pt-[max(1rem,env(safe-area-inset-top))] backdrop-blur-sm">
          <div className="mx-auto flex max-w-xl flex-wrap justify-center gap-3">
            <button type="button" autoFocus onClick={() => setLendo(false)} className={BOTAO}>Voltar à mesa</button>
            {onOutra && <button type="button" onClick={() => { setLendo(false); setVirou(false); setMexendo(false); jogo?.SendMessage(OBJETO, "Recomecar"); onOutra(); }} className={BOTAO}>Tirar outra carta</button>}
            <button type="button" onClick={onSair} className={BOTAO}>Sair da mesa</button>
          </div>
          {leitura}
        </section>
      )}
      {/* Deitado, o jogo escreve no canto de cima à esquerda: ali o botão desce. */}
      {!lendo && <button type="button" onClick={onSair} className={`${BOTAO} absolute top-[calc(.75rem+env(safe-area-inset-top))] left-[calc(.75rem+env(safe-area-inset-left))] landscape:top-auto landscape:bottom-[calc(.75rem+env(safe-area-inset-bottom))]`}>
        Sair
      </button>}
    </div>,
    document.body,
  );
}
