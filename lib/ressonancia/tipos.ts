/** Uma das cinco batidas da Terra: a frequência medida (Hz) e a força dela ao lado das outras (0 a 1). Null quando o ruído a cobriu. */
export type Modo = { f: number; a: number } | null;

/** Uma hora do sensor: as cinco batidas e o espectro de 4 a 36 Hz, em 0 a 255. */
export type Medida = {
  /** A hora de que esta leitura cuida (início, ISO). */
  hora: string;
  /** Quando ela foi medida de verdade: a própria hora ou, com a estação muda, a mesma hora de um ano antes. */
  medidaEm: string;
  modos: Modo[];
  espectro: number[];
};

/** [latitude, longitude, energia de 0 a 1] */
export type Raio = [number, number, number];
export type Raios = {
  /** Fim da janela observada (ISO) e quantos segundos ela durou. */
  ate: string;
  seg: number;
  porMinuto: number;
  pontos: Raio[];
};

export type Faixa = {
  id: number;
  titulo: string;
  origem: string;
  criada: string;
  dura: number;
  /** Batidas por minuto do tambor e a frequência da Terra que as deu. */
  bpm: number;
  f1: number;
  /** A nota de base, em Hz: a batida da Terra algumas oitavas acima. */
  raiz: number;
  porMinuto: number;
};

export type Ressonancia = {
  em: string;
  /** Null enquanto a primeira leitura não chegou. */
  raios: Raios | null;
  /** As últimas 24 horas, da mais antiga à mais nova. */
  medidas: Medida[];
  /** Da mais nova à mais antiga. */
  faixas: Faixa[];
};

/** O desenho do dia, como o dos observatórios: uma coluna a cada cinco minutos, da frequência mais grave à mais aguda. */
export type Quadro = {
  /** As 24 horas que ele cobre (ISO). */
  de: string;
  ate: string;
  /** Quando a primeira e a última coluna foram medidas de verdade. */
  medidoDe: string;
  medidoAte: string;
  colunas: number;
  linhas: number;
  /** Um byte por ponto, coluna por coluna, em base64: de 1 (fraco) a 255 (forte), e 0 onde o sensor ficou mudo. */
  pontos: string;
};

/** Os valores de livro das cinco primeiras ressonâncias (Hz), para quando uma delas não aparece na leitura. */
export const NOMINAIS = [7.83, 14.3, 20.8, 27.3, 33.8] as const;
export const ESPECTRO = { de: 4, ate: 36, passo: 0.25 } as const;
/** Cada faixa dura isto, e a cada tanto nasce outra (segundos). */
export const DURA_FAIXA = 300;
export const FAIXAS_NA_LISTA = 12;
