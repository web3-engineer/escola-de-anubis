import { GLIFO_CORPO } from "@/lib/astro/nomes";
import { caminhoAceso, CAMINHOS, SEFIROT, sefira } from "@/lib/arvore/arvore";

const R = 22;

/**
 * A Árvore da Vida. O que ainda não se acendeu aparece só como contorno, sem nome.
 * `meus` são os caminhos dos signos em que a pessoa tem planetas: quando acesos, brilham mais.
 */
export function Arvore({ acesas, meus }: { acesas: readonly number[]; meus: readonly number[] }) {
  // Letras e nomes recortam o traço que passa por trás deles.
  const recorte = { paintOrder: "stroke", stroke: "var(--color-noite)", strokeWidth: 5, strokeLinejoin: "round" } as const;
  return (
    <svg viewBox="0 0 300 572" role="group" aria-labelledby="arvore-titulo" className="mx-auto w-full max-w-[340px] text-ouro">
      <title id="arvore-titulo">{`Árvore da Vida: ${acesas.length} de 10 esferas acesas.`}</title>
      {CAMINHOS.map((c) => {
        const a = sefira(c.de);
        const b = sefira(c.para);
        const aceso = caminhoAceso(c, acesas);
        const meu = aceso && meus.includes(c.n);
        return <line key={c.n} x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke={meu ? "var(--color-brasa)" : "currentColor"} strokeOpacity={meu ? 1 : aceso ? 0.6 : 0.13} strokeWidth={meu ? 2.4 : 1} />;
      })}
      {CAMINHOS.filter((c) => caminhoAceso(c, acesas)).map((c) => {
        const a = sefira(c.de);
        const b = sefira(c.para);
        const t = c.rotulo ?? 0.5;
        return (
          <text key={c.n} x={a.x + (b.x - a.x) * t} y={a.y + (b.y - a.y) * t} textAnchor="middle" dominantBaseline="central" fontSize={meus.includes(c.n) ? 17 : 13} fill={meus.includes(c.n) ? "var(--color-ouro)" : "var(--color-cinza)"} {...recorte}>
            <title>{`${c.nome}, caminho ${c.n}`}</title>
            {c.letra}
          </text>
        );
      })}
      {SEFIROT.map((s) => {
        if (!acesas.includes(s.n)) return <circle key={s.n} cx={s.x} cy={s.y} r={R} fill="var(--color-noite)" stroke="currentColor" strokeOpacity={0.22} strokeDasharray="2 4" />;
        return (
          <a key={s.n} href={`#${s.slug}`} aria-label={`${s.nome}, ${s.sentido}`}>
            <circle cx={s.x} cy={s.y} r={R + 5} fill="currentColor" fillOpacity={0.07} />
            <circle cx={s.x} cy={s.y} r={R} fill="var(--color-carvao)" stroke="currentColor" strokeWidth={1.4} />
            {s.n === 10 ? (
              // O sinal da Terra vai desenhado: poucas fontes o têm.
              <path d={`M${s.x - 8} ${s.y}a8 8 0 1 0 16 0a8 8 0 1 0 -16 0M${s.x - 8} ${s.y}h16M${s.x} ${s.y - 8}v16`} fill="none" stroke="var(--color-pergaminho)" strokeWidth={1.4} />
            ) : (
              <text x={s.x} y={s.y} textAnchor="middle" dominantBaseline="central" fontSize={19} fill="var(--color-pergaminho)">
                {s.planeta ? GLIFO_CORPO[s.planeta] : "✶"}
              </text>
            )}
            <text x={s.x} y={s.y + R + 15} textAnchor="middle" fontSize={12} className="font-titulo" fill="var(--color-ouro)" {...recorte}>
              {s.nome}
            </text>
          </a>
        );
      })}
    </svg>
  );
}
