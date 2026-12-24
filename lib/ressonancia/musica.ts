import { regiaoPrincipal } from "./raios";
import { batida } from "./sinal";
import { DURA_FAIXA, type Faixa, type Modo, type Raio, type Raios } from "./tipos";

/**
 * A partitura: a Terra vira música sem ninguém escrever nota. Nada aqui é sorteado: a mesma leitura dá sempre a mesma faixa.
 * - O tambor bate a primeira ressonância três oitavas abaixo: 7,83 Hz viram 58,7 batidas por minuto, o passo de um coração calmo.
 * - A nota de base é a mesma frequência, quatro oitavas acima (7,83 Hz viram 125 Hz).
 * - O sino é feito das cinco ressonâncias medidas, cinco oitavas acima, cada uma com a sua força.
 * - A melodia são os raios: o norte é agudo, o sul é grave, o leste soa à direita e o oeste à esquerda.
 */
export type Som = "colchao" | "harpa" | "ney" | "sino" | "coracao" | "bordao" | "trovao";
export type Nota = { som: Som; t: number; dura: number; hz: number; forca: number; lado: number };
export type Partitura = Omit<Faixa, "criada"> & { notas: Nota[]; parciais: [number, number][] };

type Leitura = { modos: Modo[] | undefined; raios: Raios | null };

/** Escalas em afinação justa, todas sem choque entre as notas. A segunda se chama mesmo "pentatônica egípcia". */
export const ESCALAS = [
  { nome: "menor", graus: [1, 6 / 5, 4 / 3, 3 / 2, 9 / 5] },
  { nome: "egípcia", graus: [1, 9 / 8, 4 / 3, 3 / 2, 16 / 9] },
  { nome: "maior", graus: [1, 9 / 8, 5 / 4, 3 / 2, 5 / 3] },
  { nome: "do homem", graus: [1, 6 / 5, 4 / 3, 8 / 5, 9 / 5] },
] as const;

/** Quem canta em cada faixa. A roda não repete a escala junto com a voz até dar a volta. */
const VOZES = [
  { chave: "harpa", titulo: "Harpa dos raios" },
  { chave: "ney", titulo: "Sopro da tempestade" },
  { chave: "sino", titulo: "Os cinco sinos" },
  { chave: "coro", titulo: "A Terra respira" },
] as const;

/** O caminho dos acordes, em graus da escala, de dois em dois compassos. */
const CAMINHOS = [
  [0, 0, 3, 2, 0, 4, 3, 1],
  [0, 2, 3, 0, 1, 3, 4, 0],
  [0, 3, 0, 4, 2, 3, 1, 0],
];

const entre = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));

/** De 0 (céu calmo) a 1 (tempestade em todo lado): 150 raios por minuto são poucos, 3000 são muitos. */
export const agitacao = (porMinuto: number) => entre(Math.log(Math.max(1, porMinuto) / 150) / Math.log(20), 0, 1);

export function compor(id: number, { modos, raios }: Leitura): Partitura {
  const f = [0, 1, 2, 3, 4].map((n) => batida(modos, n));
  const f1 = f[0]!;
  const tempo = 8 / f1;
  const raiz = f1 * 16;
  const compasso = 4 * tempo;
  const porMinuto = raios?.porMinuto ?? 0;
  const vivo = agitacao(porMinuto);
  const voz = VOZES[id % 4]!;
  // A escala vem da segunda voz mais forte da Terra nesta hora; a roda garante que duas faixas seguidas não soem iguais.
  const fortes = [1, 2, 3, 4].map((n) => [n, modos?.[n]?.a ?? 0] as const).sort((a, b) => b[1] - a[1]);
  const escala = ESCALAS[(fortes[0]![0] - 1 + Math.floor(id / 4) + id) % 4]!;
  const caminho = CAMINHOS[Math.floor(id / 4) % CAMINHOS.length]!;
  const grau = (g: number) => escala.graus[((g % 5) + 5) % 5]! * 2 ** Math.floor(g / 5) * raiz;

  // Os raios na ordem em que caíram; se o céu não respondeu, a melodia nasce das próprias ressonâncias.
  const ceu: Raio[] = raios?.pontos.length ? raios.pontos : f.flatMap((x, i) => [0, 1, 2].map((k): Raio => [((x * 37 * (k + 1)) % 90) - 45, ((x * 53 * (i + 1)) % 100) - 100, 0.5]));
  const raio = (n: number) => ceu[(n * 7 + id) % ceu.length]!;
  const altura = (r: Raio, de: number, ate: number) => Math.round(de + ((entre(r[0], -45, 45) + 45) / 90) * (ate - de));
  const lado = (r: Raio) => entre((r[1] + 70) / 60, -1, 1) * 0.7;

  const notas: Nota[] = [];
  const por = (som: Som, t: number, dura: number, hz: number, forca: number, l = 0) => {
    if (t < DURA_FAIXA - 4) notas.push({ som, t, dura: Math.min(dura, DURA_FAIXA - t), hz, forca, lado: l });
  };
  const compassos = Math.floor((DURA_FAIXA - 8) / compasso);
  const acorde = (c: number) => caminho[Math.floor(c / 2) % caminho.length]!;
  /** Três ondas ao longo da faixa: a música enche e esvazia, como maré. */
  const mare = (c: number) => 0.5 - 0.5 * Math.cos((2 * Math.PI * 3 * c) / compassos);

  por("bordao", 0, DURA_FAIXA, raiz / 2, 1);
  if (vivo > 0.35) for (let k = 0; k < 2 + Math.round(vivo * 4); k++) por("trovao", compasso * (6 + k * 11), 9, 60, 0.4 + 0.6 * raio(k * 3)[2], lado(raio(k * 3)));

  let n = 0;
  let ultimo = 7;
  for (let c = 0; c < compassos; c++) {
    const t0 = c * compasso;
    const m = mare(c);
    const a = acorde(c);
    if (c % 2 === 0) {
      const cheio = voz.chave === "coro" ? 1.25 : 1;
      for (const [i, g] of [a, a + 2, a + 3, a + 5].entries()) por("colchao", t0, 2 * compasso, grau(g), (i ? 0.72 : 1) * cheio * (0.75 + 0.25 * m), [0, -0.5, 0.5, 0][i]!);
    }
    // O coração: forte e fraco, tum-tá. Descansa na abertura e no fim.
    if (c >= 2 && c < compassos - 3) for (const b of [0, 1, 2, 3]) {
      if (m < 0.18 && b % 2) continue;
      por("coracao", t0 + b * tempo, 0.5, raiz / 2, b ? 0.72 : 1);
      por("coracao", t0 + b * tempo + tempo * 0.3, 0.4, raiz / 2.25, b ? 0.34 : 0.45);
    }
    if (c < 3 || c >= compassos - 2) continue;

    const sinos = voz.chave === "sino" ? 2 : c % 4 === 3 ? 1 : 0;
    for (let k = 0; k < sinos; k++) {
      const r = raio(n++);
      por("sino", t0 + k * 2 * tempo + (k ? tempo / 2 : 0), 7, grau(altura(r, 0, 5)) / raiz, 0.5 + 0.5 * r[2], lado(r));
    }
    // A harpa corre em colcheias: quanto mais raios no céu, mais notas no compasso.
    const passos = voz.chave === "ney" ? 2 : Math.round((voz.chave === "harpa" ? 4 : 2) + 3 * vivo * m);
    for (let k = 0; k < passos; k++) {
      const r = raio(n++);
      const casa = Math.floor((k * 8) / passos);
      por("harpa", t0 + (casa * tempo) / 2 + (r[2] - 0.5) * 0.03, 4.5, grau(a + altura(r, 3, 12)), 0.45 + 0.55 * r[2], lado(r));
    }
    // A flauta canta quatro compassos e cala quatro. Anda por graus vizinhos: nenhum salto brusco.
    const canta = voz.chave === "ney" ? c % 8 < 5 : voz.chave === "coro" ? c % 16 >= 10 && c % 16 < 13 : false;
    if (canta) {
      const desenho = [[2, 2], [3, 1], [1, 1, 2], [4]][raio(n)[2] > 0.5 ? c % 4 : (c + 1) % 4]!;
      let b = 0;
      for (const d of desenho) {
        const alvo = altura(raio(n++), 4, 11);
        ultimo = entre(ultimo + entre(alvo - ultimo, -2, 2), 4, 11);
        por("ney", t0 + b * tempo, d * tempo, grau(ultimo), 0.8 + 0.2 * m, 0.1);
        b += d;
      }
    }
  }
  const onde = raios && regiaoPrincipal(raios.pontos);
  const forcas = f.map((_, i) => modos?.[i]?.a ?? 0.15);
  return {
    id,
    titulo: voz.titulo,
    origem: onde ? `Nascida dos raios ${onde}` : "Nascida das cinco batidas da Terra",
    dura: DURA_FAIXA,
    bpm: Math.round((600 * f1) / 8) / 10,
    f1,
    raiz: Math.round(raiz * 10) / 10,
    porMinuto,
    notas: notas.sort((a, b) => a.t - b.t),
    parciais: f.map((x, i) => [x * 32, 0.35 + 0.65 * forcas[i]!]),
  };
}
