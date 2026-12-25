import type { Coluna } from "./sinal";
import { ESPECTRO, type Quadro } from "./tipos";

const HORA = 3600_000;
export type HoraDoQuadro = { hora: string; medidaEm: string; colunas: Coluna[] };

/**
 * Junta as 24 horas num desenho só, com a mesma escala para o dia inteiro: assim se vê a força da Terra subir e descer. As
 * pontas da escala deixam de fora os 2% mais fracos e o 0,5% mais forte, para um estalo sozinho não apagar o resto.
 */
export function montarQuadro(horas: HoraDoQuadro[], ultima: Date): Quadro | null {
  if (!horas.length) return null;
  const linhas = (ESPECTRO.ate - ESPECTRO.de) / ESPECTRO.passo;
  const porHora = horas[0]!.colunas.length;
  const primeira = +ultima - 23 * HORA;
  const ordem = horas.flatMap((h) => h.colunas.flatMap((c) => c ?? [])).sort((a, b) => a - b);
  if (!ordem.length) return null;
  const min = ordem[Math.floor(ordem.length * 0.02)]!;
  const max = ordem[Math.floor((ordem.length - 1) * 0.995)]!;
  const pontos = Buffer.alloc(24 * porHora * linhas);
  for (const h of horas) {
    const n = Math.round((+new Date(h.hora) - primeira) / HORA);
    if (n < 0 || n > 23) continue;
    h.colunas.forEach((c, i) => c?.forEach((v, l) => {
      pontos[(n * porHora + i) * linhas + l] = 1 + Math.round(254 * Math.min(1, Math.max(0, (v - min) / (max - min || 1))));
    }));
  }
  const medidas = horas.map((h) => h.medidaEm).sort();
  return {
    de: new Date(primeira).toISOString(),
    ate: new Date(+ultima + HORA).toISOString(),
    medidoDe: medidas[0]!,
    medidoAte: new Date(+new Date(medidas.at(-1)!) + HORA).toISOString(),
    colunas: 24 * porHora,
    linhas,
    pontos: pontos.toString("base64"),
  };
}
