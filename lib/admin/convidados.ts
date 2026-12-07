export type ConviteComCriador = { usado_por: string | null; criador: { codinome: string | null } | null };

/** Para cada pessoa que usou um convite, o codinome de quem a convidou. */
export function convidadoPor(convites: ConviteComCriador[]): Map<string, string> {
  const mapa = new Map<string, string>();
  for (const c of convites) if (c.usado_por && c.criador?.codinome) mapa.set(c.usado_por, c.criador.codinome);
  return mapa;
}
