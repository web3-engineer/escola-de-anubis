import { GLIFO_CORPO, GLIFO_SIGNO } from "@/lib/astro/nomes";
import type { Astro } from "@/lib/conteudo/tarot";

const GLIFOS: Partial<Record<Astro, string>> = { ...GLIFO_CORPO, ...GLIFO_SIGNO };
/** Os elementos não têm sinal nas letras do sistema: são os triângulos dos alquimistas, desenhados. */
const ELEMENTOS: Partial<Record<Astro, string>> = { fogo: "M12 4 21 19.5H3Z", ar: "M12 4 21 19.5H3ZM6.5 14h11", agua: "M12 20 3 4.5h18Z" };

/** O sinal do astro, signo ou elemento que rege a carta. */
export function AstroGlifo({ astro }: { astro: Astro }) {
  const d = ELEMENTOS[astro];
  return (
    <span aria-hidden className="astro-glifo">
      {d ? <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round"><path d={d} /></svg> : GLIFOS[astro]}
    </span>
  );
}
