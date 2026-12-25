"use client";

import { createContext, useCallback, useContext, useLayoutEffect, useRef, useState, type CSSProperties, type MouseEvent, type ReactNode } from "react";
import { CapaDesenhada } from "./CapaDesenhada";

export type CapaDeLivro = { titulo: string; autor?: string; capa?: string | null; cor?: string; capaTitulo?: boolean };
type Pedido = { livro: CapaDeLivro; de: DOMRect; foto: string | null; para: string; n: number };
type Abrir = (e: MouseEvent<HTMLElement>, livro: CapaDeLivro, href: string) => void;

const Contexto = createContext<Abrir>(() => {});
/** Para o clique num livro: ele sai do lugar, a capa se abre e a página de dentro vira a página de leitura. */
export const useAbrirLivro = () => useContext(Contexto);

export function AberturaProvider({ children }: { children: ReactNode }) {
  const [pedido, setPedido] = useState<Pedido | null>(null);
  /** O livro que saiu do lugar: o vão dele fica vazio até a abertura acabar. */
  const vao = useRef<HTMLElement | null>(null);
  const repor = useCallback(() => {
    if (vao.current) vao.current.style.visibility = "";
    vao.current = null;
  }, []);
  const abrir = useCallback<Abrir>((e, livro, href) => {
    // Abrir em outra aba, ou menos movimento: é só um link.
    if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    // A capa dentro do link tocado; no botão da ficha, a capa grande da página.
    const origem = e.currentTarget.querySelector<HTMLElement>("[data-capa]") ?? document.querySelector<HTMLElement>("[data-capa='ficha']");
    if (!origem) return;
    // A imagem que já está na tela, para a capa não piscar enquanto outra carrega.
    const foto = origem.querySelector("img")?.currentSrc || livro.capa || null;
    const de = origem.getBoundingClientRect();
    repor();
    vao.current = origem;
    origem.style.visibility = "hidden";
    setPedido((p) => ({ livro, de, foto, para: href.split("#")[0]!, n: (p?.n ?? 0) + 1 }));
  }, [repor]);
  return (
    <Contexto.Provider value={abrir}>
      {children}
      {pedido && <Abertura key={pedido.n} {...pedido} aoAcabar={() => { repor(); setPedido(null); }} />}
    </Contexto.Provider>
  );
}

const CURVA = "cubic-bezier(.3, .1, .2, 1)";
/** O tempo de a capa se abrir por inteiro; antes disso a página não entra, mesmo que já tenha chegado. */
const ABRIR = 1150;
const DESISTIR = 8000;

function Abertura({ livro, de, foto, para, aoAcabar }: Pedido & { aoAcabar: () => void }) {
  const cena = useRef<HTMLDivElement>(null);
  const volume = useRef<HTMLDivElement>(null);
  const pagina = useRef<HTMLDivElement>(null);
  const fim = useRef(aoAcabar);
  useLayoutEffect(() => {
    fim.current = aoAcabar;
  });

  // Tamanho do livro no meio da tela: no computador cabe aberto (duas páginas); no celular a capa sai pela esquerda.
  const [medida] = useState(() => {
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const duas = vw >= 768;
    const l = Math.min(duas ? vw * 0.3 : vw * 0.66, (vh * 0.68) / 1.42, 420);
    return { l, a: l * 1.42, x: duas ? vw / 2 : (vw - l) / 2, y: (vh - l * 1.42) / 2, meio: (vw - l) / 2 };
  });

  useLayoutEffect(() => {
    const v = volume.current!;
    const c = cena.current!;
    let vivo = true;
    let quadro = 0;
    const escala = de.width / medida.l;
    const inicio = performance.now();
    const partida = window.location.pathname;
    v.animate(
      [
        { transform: `translate(${de.left - medida.x}px, ${de.top - medida.y}px) scale(${escala}, ${de.height / medida.a})` },
        { transform: `translate(${medida.meio - medida.x}px, 0) scale(1)`, offset: 0.45 },
        { transform: "translate(0, 0) scale(1)" },
      ],
      { duration: 1000, easing: CURVA, fill: "both" },
    );
    const sair = () => {
      if (!vivo) return;
      const destino = document.querySelector(".leitura-livro .pergaminho")?.getBoundingClientRect();
      const p = pagina.current!;
      const daqui = p.getBoundingClientRect();
      // A página do livro cresce até ficar exatamente em cima da página de leitura.
      if (destino && destino.top < window.innerHeight && destino.bottom > 0) {
        const topo = Math.max(destino.top, -20);
        const alto = Math.min(destino.bottom, window.innerHeight + 20) - topo;
        p.style.transformOrigin = "0 0";
        p.animate(
          [{ transform: "none" }, { transform: `translate(${destino.left - daqui.left}px, ${topo - daqui.top}px) scale(${destino.width / daqui.width}, ${alto / daqui.height})` }],
          { duration: 420, easing: CURVA, fill: "forwards" },
        );
      }
      c.dataset.saindo = "true";
      setTimeout(() => vivo && fim.current(), 760);
    };
    const esperar = () => {
      const passou = performance.now() - inicio;
      const chegou = window.location.pathname === para && document.querySelector(".leitura-livro .pergaminho");
      // O livro pode ter levado a outra página (um capítulo que mudou): não espera por algo que não vem.
      const desviou = passou > ABRIR + 1200 && ![partida, para].includes(window.location.pathname);
      if ((chegou && passou > ABRIR) || desviou || passou > DESISTIR) return sair();
      quadro = requestAnimationFrame(esperar);
    };
    quadro = requestAnimationFrame(esperar);
    return () => {
      vivo = false;
      cancelAnimationFrame(quadro);
    };
  }, [de, para, medida]);

  const cor = livro.cor ?? "#3a2a2a";
  return (
    <div ref={cena} className="livro-abrindo" aria-hidden>
      <div className="abertura-veu" />
      <div ref={volume} className="abertura-volume" style={{ left: medida.x, top: medida.y, width: medida.l, height: medida.a, "--cor": cor } as CSSProperties}>
        <div className="abertura-fundo" />
        <div ref={pagina} className="abertura-pagina pergaminho" />
        {[2, 1, 0].map((i) => <div key={i} className="abertura-folha" style={{ "--i": i } as CSSProperties} />)}
        <div className="abertura-capa">
          <div className="abertura-frente" style={{ background: cor }}>
            {/* eslint-disable-next-line @next/next/no-img-element -- a mesma imagem que já está carregada na página */}
            {foto && <img src={foto} alt="" className="absolute inset-0 h-full w-full object-cover" />}
            {/* E a mesma capa em tamanho grande, por cima, assim que chega: ampliada, a da estante fica borrada. */}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            {livro.capa && <img src={livro.capa} alt="" className="absolute inset-0 h-full w-full object-cover" />}
            {(!foto || livro.capaTitulo) && <span className="abertura-letras"><CapaDesenhada titulo={livro.titulo} autor={livro.autor} cor={cor} sobreCapaReal={Boolean(foto)} /></span>}
          </div>
          <div className="abertura-guarda" />
        </div>
      </div>
    </div>
  );
}
