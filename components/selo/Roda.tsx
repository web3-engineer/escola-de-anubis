import { GLIFO_CORPO, GLIFO_SIGNO, NOME_CORPO, NOME_SIGNO } from "@/lib/astro/nomes";
import { CORPOS, SIGNOS, type Mapa } from "@/lib/astro/tipos";

const C = 200;

type Ponto = { id: string; glifo: string; nome: string; lon: number };

/** Afasta para dentro os glifos que ficam a menos de 7° do anterior, em até três níveis. */
function espalhar(pontos: Ponto[]): (Ponto & { r: number })[] {
  const ordenados = [...pontos].sort((a, b) => a.lon - b.lon);
  return ordenados.reduce<(Ponto & { r: number; nivel: number })[]>((acc, p) => {
    const ant = acc.at(-1);
    const nivel = ant && p.lon - ant.lon < 7 ? (ant.nivel + 1) % 3 : 0;
    return [...acc, { ...p, nivel, r: 136 - nivel * 19 }];
  }, []);
}
const rad = (g: number) => (g * Math.PI) / 180;

/**
 * Roda do Selo. O Ascendente fica à esquerda e o zodíaco corre no sentido anti-horário, como num mapa
 * tradicional. Sem hora conhecida, Áries 0° fica à esquerda e não há casas.
 */
export function Roda({ mapa }: { mapa: Mapa }) {
  const ref = mapa.asc ?? 0;
  const ponto = (lon: number, r: number) => {
    const a = rad(180 + lon - ref);
    return { x: C + r * Math.cos(a), y: C - r * Math.sin(a) };
  };
  const linha = (lon: number, r1: number, r2: number) => {
    const a = ponto(lon, r1);
    const b = ponto(lon, r2);
    return { x1: a.x, y1: a.y, x2: b.x, y2: b.y };
  };

  const posicionados = espalhar([
    ...CORPOS.map((c) => ({ id: c as string, glifo: GLIFO_CORPO[c], nome: NOME_CORPO[c], lon: mapa.corpos[c].lon })),
    { id: "nodo", glifo: "☊", nome: "Nodo Norte", lon: mapa.nodoNorte.lon },
  ]);

  return (
    <svg viewBox="0 0 400 400" role="img" aria-labelledby="roda-titulo" className="mx-auto w-full max-w-[440px] text-ouro">
      <title id="roda-titulo">{`Roda do Selo: posição do Sol, da Lua, dos planetas e do Nodo Norte nos signos${mapa.cuspides ? " e nas casas" : ""}.`}</title>
      <circle cx={C} cy={C} r={192} fill="none" stroke="currentColor" strokeOpacity={0.55} />
      <circle cx={C} cy={C} r={160} fill="none" stroke="currentColor" strokeOpacity={0.45} />
      <circle cx={C} cy={C} r={62} fill="none" stroke="currentColor" strokeOpacity={0.25} />

      {SIGNOS.map((s, i) => {
        const meio = ponto(i * 30 + 15, 176);
        return (
          <g key={s}>
            <line {...linha(i * 30, 160, 192)} stroke="currentColor" strokeOpacity={0.45} />
            <text x={meio.x} y={meio.y} textAnchor="middle" dominantBaseline="central" fontSize={17} fill="currentColor">
              <title>{NOME_SIGNO[s]}</title>
              {GLIFO_SIGNO[s]}
            </text>
          </g>
        );
      })}

      {mapa.cuspides?.map((cusp, i) => {
        const prox = mapa.cuspides![(i + 1) % 12]!;
        const meio = cusp + (((prox - cusp + 360) % 360) / 2);
        const n = ponto(meio, 74);
        const angular = i % 3 === 0;
        return (
          <g key={i}>
            <line {...linha(cusp, 62, 160)} stroke={angular ? "var(--color-brasa)" : "currentColor"} strokeOpacity={angular ? 0.9 : 0.22} strokeWidth={angular ? 1.4 : 1} />
            <text x={n.x} y={n.y} textAnchor="middle" dominantBaseline="central" fontSize={12} fill="var(--color-cinza)">
              {i + 1}
            </text>
          </g>
        );
      })}

      {mapa.asc !== null && (
        // Dentro do círculo central, na ponta da linha do Ascendente (fora da roda ele caía além do viewBox e sumia).
        <text {...ponto(mapa.asc, 57)} textAnchor="start" dominantBaseline="central" fontSize={10} letterSpacing={1.5} fill="var(--color-brasa)">
          ASC
        </text>
      )}

      {posicionados.map((p) => {
        const g = ponto(p.lon, p.r);
        return (
          <g key={p.id}>
            <line {...linha(p.lon, 156, 160)} stroke="var(--color-pergaminho)" strokeOpacity={0.8} />
            <text x={g.x} y={g.y} textAnchor="middle" dominantBaseline="central" fontSize={p.id === "sol" || p.id === "lua" ? 19 : 15} fill="var(--color-pergaminho)">
              <title>{p.nome}</title>
              {p.glifo}
            </text>
          </g>
        );
      })}
    </svg>
  );
}
