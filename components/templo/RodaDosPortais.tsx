"use client";

import Link from "next/link";
import { useEffect, useRef, type CSSProperties, type ReactNode } from "react";
import { useMenosMovimento } from "@/components/rito/FiguraTracos";
import { PORTAIS } from "@/lib/templo/portais";
import { IconePortal } from "./IconePortal";
import { useGiro } from "./useGiro";

/** Onde os quatro ícones ficam quando a roda está parada: nas diagonais. */
const REPOUSO = 45;
/** Graus por segundo quando ninguém mexe. */
const PASSEIO = 3;

/** O círculo do Templo com os quatro lugares do céu na borda. Eles passeiam devagar e o dedo gira a roda, como uma roleta. */
export function RodaDosPortais({ angulo, dia, children }: { angulo: number; dia: number; children: ReactNode }) {
  const roda = useRef<HTMLElement>(null);
  const calmo = useMenosMovimento();
  const giro = useRef(REPOUSO);
  const vel = useRef(0);
  const parada = useRef(false);

  const mostrar = () => roda.current?.style.setProperty("--giro", `${giro.current.toFixed(2)}deg`);
  useGiro(roda, {
    aoPegar: () => { parada.current = true; vel.current = 0; },
    aoGirar: (g) => { giro.current += g; mostrar(); },
    aoSoltar: (v) => { vel.current = calmo ? 0 : Math.max(-900, Math.min(900, v)); },
    aoLargar: () => { parada.current = false; },
  });

  useEffect(() => {
    const el = roda.current;
    if (!el) return;
    if (calmo || typeof IntersectionObserver === "undefined") {
      // A preferência chega depois da primeira pintura: desfaz o giro de chegada que já tinha começado.
      giro.current = REPOUSO;
      el.style.setProperty("--giro", `${REPOUSO}deg`);
      return;
    }
    let pedido = 0, antes = 0, vivido = 0, visivel = true, sobre = false;
    // Chega girando e pousa.
    giro.current = REPOUSO - 210;
    const quadro = (t: number) => {
      pedido = 0;
      if (!visivel || document.hidden) return void (antes = 0);
      const dt = antes ? Math.min(0.05, (t - antes) / 1000) : 0;
      antes = t;
      if (!parada.current) {
        vivido += dt;
        const chegada = vivido < 3 ? 210 * 1.38 * Math.exp(-vivido * 1.38) : 0;
        vel.current *= Math.exp(-dt * 1.5);
        if (Math.abs(vel.current) < 1) vel.current = 0;
        const v = chegada + vel.current + (sobre ? 0 : PASSEIO);
        if (v) { giro.current += v * dt; mostrar(); }
      }
      pedido = requestAnimationFrame(quadro);
    };
    const seguir = () => { if (!pedido) pedido = requestAnimationFrame(quadro); };
    // O mouse ou o teclado em cima de um ícone segura a roda, para dar tempo de escolher.
    const entra = (e: Event) => { if ((e.target as Element).closest?.("a")) sobre = true; };
    const sai = () => { sobre = false; };
    const vista = new IntersectionObserver(([e]) => { visivel = e?.isIntersecting ?? true; if (visivel) seguir(); });
    vista.observe(el);
    el.addEventListener("pointerover", entra);
    el.addEventListener("pointerout", sai);
    el.addEventListener("focusin", entra);
    el.addEventListener("focusout", sai);
    document.addEventListener("visibilitychange", seguir);
    seguir();
    return () => {
      cancelAnimationFrame(pedido);
      vista.disconnect();
      el.removeEventListener("pointerover", entra);
      el.removeEventListener("pointerout", sai);
      el.removeEventListener("focusin", entra);
      el.removeEventListener("focusout", sai);
      document.removeEventListener("visibilitychange", seguir);
    };
  }, [calmo]);

  return (
    <nav ref={roda} aria-label="Lugares do céu" className="roda-portais" style={{ "--giro": `${REPOUSO}deg` } as CSSProperties}>
      {children}
      {PORTAIS.map((p, i) => (
        <span key={p.href} className="roda-raio" style={{ "--lugar": `${i * 90}deg` } as CSSProperties}>
          <Link href={p.href} aria-label={p.titulo} draggable={false} className="roda-portal">
            <IconePortal de={p.href} angulo={angulo} dia={dia} />
            <span aria-hidden className="roda-nome">{p.nome}</span>
          </Link>
        </span>
      ))}
    </nav>
  );
}
