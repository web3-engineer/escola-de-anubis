import Image from "next/image";
import { Circulo } from "@/components/ornamentos/Circulo";

/** Estrelas fixas (gerador determinístico, para o HTML do servidor e do cliente coincidirem). */
const ESTRELAS = (() => {
  let seed = 7;
  const rnd = () => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  };
  return Array.from({ length: 46 }, () => ({
    x: rnd() * 100,
    y: rnd() * 88,
    t: 1 + rnd() * 1.8,
    d: rnd() * 6,
    p: 3 + rnd() * 4,
    o: 0.35 + rnd() * 0.5,
  }));
})();

/**
 * Fundo do Templo: Anúbis ao fundo, com nebulosa, poeira de estrelas e um halo
 * girando bem devagar atrás dele. Tudo decorativo, por trás do conteúdo e sem
 * capturar cliques. O pai precisa ser `relative isolate`.
 */
export function FundoTemplo() {
  return (
    <div
      aria-hidden
      className="pointer-events-none absolute -top-10 -inset-x-5 -z-10 h-[40rem] overflow-hidden md:-inset-x-10 md:h-[46rem] [mask-composite:intersect] [mask-image:linear-gradient(to_bottom,black_62%,transparent_100%),linear-gradient(to_right,transparent,black_14%,black_86%,transparent)]"
    >
      {/* nebulosa: violeta do cajado, brasa e um fio de ouro */}
      <div className="templo-nebulosa absolute inset-0" />

      {/* estrelas */}
      {ESTRELAS.map((e, i) => (
        <span
          key={i}
          className="templo-estrela absolute rounded-full bg-pergaminho"
          style={{
            left: `${e.x}%`,
            top: `${e.y}%`,
            width: `${e.t}px`,
            height: `${e.t}px`,
            opacity: e.o,
            animationDuration: `${e.p}s`,
            animationDelay: `-${e.d}s`,
            boxShadow: e.t > 2 ? "0 0 6px 1px rgb(255 243 220 / .55)" : undefined,
          }}
        />
      ))}

      {/* halo atrás da cabeça */}
      <div className="absolute top-[3%] left-1/2 aspect-square w-[min(120vw,40rem)] -translate-x-1/2 md:top-[-2%] md:right-[-6%] md:left-auto md:translate-x-0">
        <Circulo className="templo-halo h-full w-full text-ouro/35" />
        <Circulo marcas={false} className="templo-halo-inverso absolute inset-[14%] h-[72%] w-[72%] text-[#b98cff]/30" />
      </div>

      {/* escurece a esquerda para o texto continuar legível */}
      <div className="absolute inset-0 bg-[linear-gradient(90deg,rgb(11_7_7/.85)_0%,rgb(11_7_7/.35)_45%,transparent_75%)] max-md:bg-[linear-gradient(180deg,rgb(11_7_7/.5),transparent_40%)]" />

      <Image
        src="/arte/anubis-guardiao.webp"
        alt=""
        width={1122}
        height={1402}
        priority
        sizes="(max-width: 768px) 80vw, 560px"
        className="absolute top-0 left-1/2 h-full w-auto max-w-none -translate-x-1/2 opacity-45 md:right-[1%] md:left-auto md:translate-x-0 md:opacity-80 drop-shadow-[0_0_40px_rgb(140_70_220/.35)]"
      />
    </div>
  );
}
