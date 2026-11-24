import Image from "next/image";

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
 * A Pesagem do Coração fica atrás do conteúdo, com a nebulosa e as estrelas.
 * O pai precisa ser `relative isolate`.
 */
export function FundoTemplo() {
  return (
    <div
      aria-hidden
      className="pointer-events-none absolute -top-10 -inset-x-5 -z-10 h-[36rem] overflow-hidden md:-inset-x-10 md:h-[42rem] [mask-composite:intersect] [mask-image:linear-gradient(to_bottom,black_72%,transparent),linear-gradient(to_right,transparent,black_8%,black_92%,transparent)]"
    >
      <div className="templo-nebulosa absolute inset-0" />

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

      <Image
        src="/arte/pesagem-do-coracao.webp"
        alt=""
        width={980}
        height={1225}
        fetchPriority="high"
        loading="eager"
        sizes="(min-width: 768px) 464px, (min-width: 480px) 480px, 100vw"
        className="fundo-templo-arte absolute -top-4 left-1/2 h-auto w-[min(100%,30rem)] -translate-x-1/2 opacity-85 mix-blend-screen [mask-image:linear-gradient(to_right,transparent,black_8%,black_95%,transparent)] md:-top-8 md:right-0 md:left-auto md:w-[29rem] md:translate-x-0"
      />

      <div className="fundo-templo-escurecer absolute inset-0 bg-[linear-gradient(to_bottom,rgb(11_7_7/.9)_12%,rgb(11_7_7/.72)_29%,transparent_47%)] md:bg-[linear-gradient(to_right,rgb(11_7_7/.9)_4%,rgb(11_7_7/.6)_39%,transparent_66%)]" />
    </div>
  );
}
