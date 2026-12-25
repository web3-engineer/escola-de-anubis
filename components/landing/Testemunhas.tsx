import Link from "next/link";
import type { CSSProperties } from "react";
import { LinkComecar } from "@/components/portal/LinkComecar";
import type { Volta } from "@/lib/paginaInicial";

const BOTAO = "landing-botao mt-7 inline-block px-8 py-3.5 font-titulo text-[1.05rem] tracking-[0.04em]";

/** Sete lamparinas em arco; a do meio, mais perto de quem olha, é a da pessoa e acende quando ela chega (ver .lamparina em globals.css). */
const LAMPARINAS = [
  { x: 74, y: 120, e: 0.62 }, { x: 196, y: 150, e: 0.78 }, { x: 330, y: 176, e: 0.94 },
  { x: 500, y: 204, e: 1.34 },
  { x: 670, y: 176, e: 0.94 }, { x: 804, y: 150, e: 0.78 }, { x: 926, y: 120, e: 0.62 },
];

export function Testemunhas({ voltar }: { voltar?: Volta }) {
  return (
    <section id="testemunhas" className="mx-auto max-w-6xl px-5 py-20 md:px-8 lg:py-28">
      <div data-surge="" className="cristal testemunhas px-6 pb-10 text-center md:px-12 md:pb-14">
        <svg aria-hidden viewBox="0 0 1000 270" className="testemunhas-luzes">
          <defs>
            <radialGradient id="lz-brilho"><stop offset="0" stopColor="#ffdf9a" stopOpacity=".95" /><stop offset=".35" stopColor="#ffb648" stopOpacity=".38" /><stop offset="1" stopColor="#ff9a2e" stopOpacity="0" /></radialGradient>
            <linearGradient id="lz-chama" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stopColor="#ff8a1e" /><stop offset=".45" stopColor="#ffc95a" /><stop offset="1" stopColor="#fffbe8" /></linearGradient>
            <linearGradient id="lz-barro" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#f2cd80" /><stop offset=".4" stopColor="#b57a2c" /><stop offset="1" stopColor="#5b360f" /></linearGradient>
          </defs>
          {LAMPARINAS.map((l, i) => (
            <g key={l.x} transform={`translate(${l.x} ${l.y}) scale(${l.e})`} className={i === 3 ? "lamparina lamparina-sua" : "lamparina"} style={{ "--vez": Math.abs(3 - i) } as CSSProperties}>
              <g className="lamparina-fogo">
                <circle cy="-46" r="92" fill="url(#lz-brilho)" />
                <path className="lamparina-chama" d="M0-104C10-80 20-66 20-48C20-34 11-24 0-24C-11-24-20-34-20-48C-20-66-10-80 0-104Z" fill="url(#lz-chama)" />
              </g>
              <path d="M0-28V-12" stroke="#3a240c" strokeWidth="4" strokeLinecap="round" />
              <path d="M-54-14C-50 22-24 38 0 38S50 22 54-14Z" fill="url(#lz-barro)" />
              <ellipse cy="-14" rx="54" ry="10" fill="#7a4d18" />
              <ellipse cy="-13" rx="44" ry="6.5" fill="#2b1a08" />
              <path d="M-20 38H20L25 47H-25Z" fill="#7a4d18" />
            </g>
          ))}
        </svg>
        <h2 className="mx-auto max-w-[20ch] font-titulo text-[clamp(1.75rem,4.6vw,2.9rem)] leading-[1.12] text-balance">Uma casa feita de testemunhas</h2>
        <p className="mx-auto mt-5 max-w-[42ch] font-leitura text-[1.4rem] leading-snug text-balance text-pergaminho/95">Gente que viu a magia transformar a própria vida, e conta. A lamparina do meio espera por você.</p>
        {voltar ? <Link href={voltar.href} className={BOTAO}>{voltar.nome}</Link> : <LinkComecar className={BOTAO}>Ser testemunha</LinkComecar>}
        <p className="mx-auto mt-6 max-w-[46ch] text-[1rem] text-pergaminho/80">Os relatos ficam nos perfis, entre os membros. Cada um conta o que viveu: não é promessa de resultado.</p>
      </div>
    </section>
  );
}
