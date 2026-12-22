export const SIGNOS = [
  "aries", "touro", "gemeos", "cancer", "leao", "virgem",
  "libra", "escorpiao", "sagitario", "capricornio", "aquario", "peixes",
] as const;
export type Signo = (typeof SIGNOS)[number];

export const CORPOS = [
  "sol", "lua", "mercurio", "venus", "marte", "jupiter", "saturno", "urano", "netuno", "plutao",
] as const;
export type Corpo = (typeof CORPOS)[number];

export type EntradaMapa = {
  /** YYYY-MM-DD no horário local do nascimento */
  data: string;
  /** HH:mm local, ou null quando a pessoa não sabe a hora */
  hora: string | null;
  lat: number;
  lon: number;
  fusoIana: string;
};

export type PosicaoCorpo = { lon: number; signo: Signo; grau: number; casa: number | null; retrogrado: boolean };

export type Mapa = {
  versao: 1;
  horaConhecida: boolean;
  corpos: Record<Corpo, PosicaoCorpo>;
  asc: number | null;
  mc: number | null;
  cuspides: number[] | null;
  sistemaCasas: "placidus" | "iguais" | null;
  nodoNorte: { lon: number; signo: Signo; grau: number; casa: number | null };
  raios: { alma: number | null; personalidade: number; dominante: number };
  /** Só sem a hora: os corpos que mudaram de signo naquele dia. Mapas antigos não têm (ver `signosPossiveis`). */
  signosDoDia?: Partial<Record<Corpo, Signo[]>>;
};
