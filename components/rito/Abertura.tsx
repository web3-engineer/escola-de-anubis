"use client";

import { useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import { ajustar, criarChuva, desenharRoda, lerCores, quadroDaAbertura, quadroDaEntrada, roda } from "@/lib/rito/cena";

/**
 * A abertura do rito em tela cheia: chuva de hieróglifos e a roda que se desenha. Chama `aoTerminar` uma vez, no fim ou em
 * "Pular" (ou Esc). Quem a usa não a monta para quem pede menos movimento.
 * `entrada`: a versão curta, para quem já é da casa e acabou de entrar.
 */
export function Abertura({ aoTerminar, entrada = false }: { aoTerminar: () => void; entrada?: boolean }) {
  const chuvaRef = useRef<HTMLCanvasElement>(null);
  const rodaRef = useRef<HTMLCanvasElement>(null);
  const pularRef = useRef<HTMLButtonElement>(null);
  const terminar = useRef(aoTerminar);
  useEffect(() => {
    terminar.current = aoTerminar;
  }, [aoTerminar]);
  const acabou = useRef(false);
  const encerrar = () => {
    if (acabou.current) return;
    acabou.current = true;
    terminar.current();
  };

  useEffect(() => {
    pularRef.current?.focus({ preventScroll: true });
    const rolagem = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const tecla = (e: KeyboardEvent) => {
      if (e.key === "Escape") encerrar();
      if (e.key === "Tab") e.preventDefault(); // "Pular" é o único controle: o foco não vai para a página coberta
    };
    window.addEventListener("keydown", tecla);

    const c1 = chuvaRef.current!;
    const c2 = rodaRef.current!;
    const chuva = c1.getContext("2d");
    const desenho = c2.getContext("2d");
    // Sem canvas, ou com a aba escondida (onde os quadros não rodam), o rito não pode ficar preso aqui.
    const garantia = setTimeout(encerrar, chuva && desenho ? 9000 : 0);
    let quadro = 0;
    let dimensionar = () => {};
    if (chuva && desenho) {
      const cores = lerCores();
      let { w, h } = ajustar(c1, chuva);
      ajustar(c2, desenho);
      let chover = criarChuva(w, h);
      dimensionar = () => {
        ({ w, h } = ajustar(c1, chuva));
        ajustar(c2, desenho);
        chover = criarChuva(w, h);
      };
      window.addEventListener("resize", dimensionar);
      let anterior: number | undefined;
      let s = 0;
      const passo = (t: number) => {
        // Aparelho lento perde quadros, não tempo; só uma pausa longa (aba escondida) não conta.
        const dt = Math.min(0.25, (t - (anterior ?? t)) / 1000);
        anterior = t;
        s += dt;
        const q = (entrada ? quadroDaEntrada : quadroDaAbertura)(s, w, h);
        roda.giro += dt * q.giro;
        chover(chuva, dt, q.chuva, cores);
        desenharRoda(desenho, w, h, cores, q);
        if (q.fim) encerrar();
        quadro = requestAnimationFrame(passo);
      };
      quadro = requestAnimationFrame(passo);
    }
    return () => {
      clearTimeout(garantia);
      cancelAnimationFrame(quadro);
      window.removeEventListener("resize", dimensionar);
      window.removeEventListener("keydown", tecla);
      document.body.style.overflow = rolagem;
    };
  }, [entrada]);

  // No <body>, para cobrir tudo: rodapé, botão de tema, avisos.
  return createPortal(
    <div role="dialog" aria-modal="true" aria-label={entrada ? "A Escola está se abrindo" : "O rito está se abrindo"} className="rito-abertura fixed inset-0 z-[100] bg-noite">
      <canvas ref={chuvaRef} aria-hidden className="absolute inset-0 h-full w-full" />
      <canvas ref={rodaRef} aria-hidden className="absolute inset-0 h-full w-full" />
      {entrada && (
        <p className="entrada-saudacao absolute inset-x-6 bottom-[16dvh] text-center font-titulo text-[1.35rem] tracking-[0.06em] text-ouro">Que bom ter você de volta</p>
      )}
      <button
        ref={pularRef}
        type="button"
        onClick={encerrar}
        className="absolute right-[max(1rem,env(safe-area-inset-right))] bottom-[max(1rem,env(safe-area-inset-bottom))] bg-noite/70 px-4 py-3 text-sm text-pergaminho/90 underline underline-offset-4 hover:text-ouro"
      >
        Pular
      </button>
    </div>,
    document.body,
  );
}
