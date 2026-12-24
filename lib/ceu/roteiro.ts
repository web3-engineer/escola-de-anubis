/** A cena do céu no tempo (segundos): a noite gira riscando estrelas, para no minuto do nascimento e então se desenha. */
export const DURACAO_CEU = 9.5;
/** Quando o céu para de girar. */
export const PARADA = 4;
/** Quando as linhas começam, contado da parada, e quanto levam. */
export const RISCAR = [-0.3, 3.4] as const;
/** Quanto o céu gira até parar (radianos): umas oito horas de noite. */
const VOLTA = 2.2;

const limitar = (v: number) => Math.max(0, Math.min(1, v));
const suave = (v: number) => v * v * (3 - 2 * v);

export function quadroDoCeu(s: number) {
  const falta = 1 - limitar(s / PARADA);
  return {
    luz: suave(limitar(s / 1.8)),
    giro: VOLTA * falta ** 3,
    /** Tamanho do risco de cada estrela: acompanha a velocidade do giro. */
    rastro: Math.min(0.5, VOLTA * 3 * falta ** 2 * 0.09),
    linhas: limitar((s - PARADA - RISCAR[0]) / RISCAR[1]),
    corpos: suave(limitar((s - PARADA - 0.4) / 1.4)),
    aproxima: 1 + 0.09 * suave(limitar(s / DURACAO_CEU)),
    fim: s >= DURACAO_CEU,
  };
}
