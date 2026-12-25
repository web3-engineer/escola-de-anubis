import type { ReactNode } from "react";
import { PORTAIS, type Portal } from "@/lib/templo/portais";
import Link from "next/link";
import { IconePortal } from "./IconePortal";

/** Um objeto da Escola em exposição: flutua na luz, sobre um pedestal egípcio, com a placa dizendo o que se vê. */
export function Estande({ titulo, placa, children }: { titulo: string; placa: ReactNode; children: ReactNode }) {
  return (
    <section className="estande">
      <h1 className="relative text-center font-titulo text-[clamp(1.55rem,6.6vw,2.2rem)] leading-tight text-balance text-ouro">{titulo}</h1>
      <div className="estande-objeto">{children}</div>
      <div className="estande-pedestal">
        <Pedestal />
        <div className="estande-placa" aria-live="polite">{placa}</div>
      </div>
    </section>
  );
}

/** Cornija de templo com as folhas esmaltadas, o rolo de ouro e o corpo de pedra escura, que se alarga para baixo. */
const Pedestal = () => (
  <svg aria-hidden viewBox="0 0 400 196" preserveAspectRatio="none" className="absolute inset-0 h-full w-full">
    <defs>
      <linearGradient id="es-ouro" x1="0" x2="1"><stop offset="0" stopColor="#6d4617" /><stop offset=".22" stopColor="#d9ab5c" /><stop offset=".5" stopColor="#fff0c0" /><stop offset=".78" stopColor="#d9ab5c" /><stop offset="1" stopColor="#6d4617" /></linearGradient>
      <linearGradient id="es-pedra" x1="0" x2="1"><stop offset="0" stopColor="#0c0912" /><stop offset=".5" stopColor="#2c2136" /><stop offset="1" stopColor="#0c0912" /></linearGradient>
      <radialGradient id="es-topo"><stop offset="0" stopColor="#fff6d8" /><stop offset=".55" stopColor="#e8bf73" /><stop offset="1" stopColor="#7b5220" /></radialGradient>
      <linearGradient id="es-sombra" x1="0" x2="1"><stop offset="0" stopColor="#000" stopOpacity=".6" /><stop offset=".3" stopColor="#000" stopOpacity="0" /><stop offset=".7" stopColor="#000" stopOpacity="0" /><stop offset="1" stopColor="#000" stopOpacity=".6" /></linearGradient>
    </defs>
    <path d="M20 13Q30 38 58 46H342Q370 38 380 13Z" fill="#1b1430" />
    {Array.from({ length: 24 }, (_, i) => {
      const a = 22 + i * 14.9, b = 59 + i * 11.8;
      return <path key={i} d={`M${a} 13H${a + 11.4}Q${(a + b) / 2 + 11} 34 ${b + 9} 45H${b}Q${(a + b) / 2 - 1} 34 ${a} 13Z`} fill={["#1f5fa8", "#c9973f", "#8e2f2a", "#c9973f"][i % 4]} />;
    })}
    <path d="M20 13Q30 38 58 46H342Q370 38 380 13Z" fill="url(#es-sombra)" />
    <ellipse cx="200" cy="12" rx="182" ry="10" fill="url(#es-ouro)" />
    <ellipse cx="200" cy="10.5" rx="172" ry="7.5" fill="url(#es-topo)" />
    <rect x="52" y="45" width="296" height="8" rx="4" fill="url(#es-ouro)" />
    <path d="M62 53H338L354 182H46Z" fill="url(#es-pedra)" stroke="url(#es-ouro)" strokeWidth="2" />
    <path d="M74 63H326L339 173H61Z" fill="none" stroke="url(#es-ouro)" strokeWidth="1" opacity=".55" />
    <rect x="30" y="181" width="340" height="14" rx="3" fill="url(#es-ouro)" />
  </svg>
);

/** Os outros objetos do céu, para ir de um a outro sem voltar ao Templo. */
export function OutrosPortais({ aqui, angulo, dia }: { aqui: Portal; angulo: number; dia: number }) {
  return (
    <nav aria-label="Outros lugares do céu" className="mx-auto grid max-w-md grid-cols-3 items-start gap-3 pt-2">
      {PORTAIS.filter((p) => p.href !== aqui).map((p) => (
        <Link key={p.href} href={p.href} className="flex flex-col items-center gap-3 text-center text-[1rem] leading-tight text-pergaminho hover:text-ouro">
          <IconePortal de={p.href} angulo={angulo} dia={dia} />
          {p.titulo}
        </Link>
      ))}
    </nav>
  );
}
