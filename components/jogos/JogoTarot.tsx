"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { lerTiragem, PASTA_DO_JOGO, type CartaDaTiragem } from "@/lib/jogos/tarot";
import { toqueParaMouse } from "@/lib/jogos/toqueParaMouse";

type Unity = { Quit: () => Promise<void> };
type CriarUnity = (canvas: HTMLCanvasElement, config: Record<string, unknown>, progresso: (p: number) => void) => Promise<Unity>;
declare global {
  interface Window { createUnityInstance?: CriarUnity }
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

/** O jogo em tela cheia, por cima da Escola. Montar baixa e abre o jogo; desmontar encerra e devolve a memória. */
export function JogoTarot({ onTiragem, onSair }: { onTiragem: (cartas: CartaDaTiragem[] | null) => void; onSair: () => void }) {
  const palco = useRef<HTMLDivElement>(null);
  const avisar = useRef(onTiragem);
  const [progresso, setProgresso] = useState(0);
  const [estado, setEstado] = useState<"abrindo" | "pronto" | "erro">("abrindo");

  useEffect(() => { avisar.current = onTiragem; }, [onTiragem]);

  useEffect(() => {
    // O canvas nasce aqui, e não no JSX: o Unity não reaproveita um canvas que já encerrou.
    const canvas = document.createElement("canvas");
    canvas.id = "unity-canvas";
    canvas.tabIndex = 0;
    canvas.setAttribute("aria-label", "Tiragem de três cartas");
    canvas.style.cssText = "display:block;width:100%;height:100%;outline:0;touch-action:none;-webkit-tap-highlight-color:transparent";
    palco.current!.prepend(canvas);

    let saiu = false;
    const soltarToque = toqueParaMouse(canvas);
    const fim = (e: Event) => avisar.current(lerTiragem((e as CustomEvent).detail));
    const nova = () => avisar.current(null);
    window.addEventListener("tarot:fim", fim);
    window.addEventListener("tarot:nova", nova);
    const rolagem = document.documentElement.style.overflow;
    document.documentElement.style.overflow = "hidden";

    const jogo = carregarUnity().then((criar) => {
      if (saiu) return null;
      return criar(
        canvas,
        {
          dataUrl: `${PASTA_DO_JOGO}/jogo.data.br`,
          frameworkUrl: `${PASTA_DO_JOGO}/jogo.framework.js.br`,
          codeUrl: `${PASTA_DO_JOGO}/jogo.wasm.br`,
          companyName: "Estudio",
          productName: "Tarot Cosmico",
          productVersion: "0.1.0",
          devicePixelRatio: Math.min(window.devicePixelRatio || 1, 2),
          showBanner: (m: string, tipo: string) => { if (tipo === "error" && !saiu) setEstado("erro"); else console.warn(m); },
        },
        (p) => { if (!saiu) setProgresso(p); },
      );
    });
    jogo.then(
      (u) => { if (u && !saiu) { setEstado("pronto"); canvas.focus(); } },
      (e) => { console.error("tarot:", e); if (!saiu) setEstado("erro"); },
    );

    return () => {
      saiu = true;
      soltarToque();
      window.removeEventListener("tarot:fim", fim);
      window.removeEventListener("tarot:nova", nova);
      document.documentElement.style.overflow = rolagem;
      // Sair no meio do carregamento também encerra, assim que ele terminar.
      void jogo.then((u) => u?.Quit()).catch(() => {}).finally(() => canvas.remove());
    };
  }, []);

  return createPortal(
    <div role="dialog" aria-modal="true" aria-label="Tiragem de três cartas" className="fixed inset-0 z-[90] h-dvh bg-[#05030f] text-[#f4e6c4]">
      <div ref={palco} className="absolute inset-0" />
      {estado !== "pronto" && (
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-5 bg-[radial-gradient(circle_at_50%_45%,#24145a,#0a0620_45%,#05030f_75%)] px-6 text-center">
          {estado === "abrindo" ? (
            <>
              <p role="status" className="font-leitura text-xl italic">Alinhando as estrelas…</p>
              <div role="progressbar" aria-label="Carregando" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(progresso * 100)} className="h-0.5 w-48 bg-white/15">
                <div className="h-full bg-[#e9b95c] transition-[width] duration-300" style={{ width: `${progresso * 100}%` }} />
              </div>
            </>
          ) : (
            <p role="alert" className="max-w-sm font-leitura text-xl">A mesa não abriu. Confira a conexão, saia e tente de novo.</p>
          )}
        </div>
      )}
      {/* Deitado, o jogo escreve no canto de cima à esquerda: ali o botão desce. */}
      <button type="button" onClick={onSair} className="absolute top-[calc(.75rem+env(safe-area-inset-top))] left-[calc(.75rem+env(safe-area-inset-left))] min-h-11 landscape:top-auto landscape:bottom-[calc(.75rem+env(safe-area-inset-bottom))] rounded-full border border-[#e9b95c]/50 bg-[#05030f]/70 px-4 font-titulo text-sm tracking-[0.08em] text-[#e9b95c]">
        Sair
      </button>
    </div>,
    document.body,
  );
}
