import { ESPECTRO, NOMINAIS, type Modo } from "./tipos";

type Bloco = { canal: string; inicio: number; amostras: number[] };

/** Lê miniSEED 2 (Steim 1 e 2), o formato das redes sísmicas: cada bloco com o canal, o instante em que começa e as amostras. */
function lerBlocos(buf: Buffer): Bloco[] {
  const blocos: Bloco[] = [];
  for (let p = 0; p + 48 <= buf.length; ) {
    const canal = buf.toString("latin1", p + 15, p + 18).trim();
    const n = buf.readUInt16BE(p + 30);
    const dados = p + buf.readUInt16BE(p + 44);
    // Ano, dia do ano, hora, minuto, segundo e décimos de milésimo.
    const inicio = Date.UTC(buf.readUInt16BE(p + 20), 0, buf.readUInt16BE(p + 22), buf[p + 24], buf[p + 25], buf[p + 26], buf.readUInt16BE(p + 28) / 10);
    let codigo = 11;
    let tamanho = 512;
    for (let b = buf.readUInt16BE(p + 46), voltas = 0; b && voltas < 16; b = buf.readUInt16BE(p + b + 2), voltas++) {
      if (buf.readUInt16BE(p + b) !== 1000) continue;
      codigo = buf[p + b + 4]!;
      tamanho = 2 ** buf[p + b + 6]!;
    }
    if (codigo !== 10 && codigo !== 11) throw new Error(`miniSEED com código ${codigo}`);
    const fim = p + tamanho;
    if (tamanho < 128 || fim > buf.length) throw new Error("miniSEED cortado");
    const saltos: number[] = [];
    let valor = 0;
    for (let q = dados; q + 64 <= fim && saltos.length < n; q += 64) {
      const mapa = buf.readUInt32BE(q);
      for (let i = 1; i < 16 && saltos.length < n; i++) {
        const o = q + 4 * i;
        if (q === dados && i === 1) valor = buf.readInt32BE(o);
        const c = (mapa >>> (30 - 2 * i)) & 3;
        if (!c) continue;
        const w = buf.readUInt32BE(o);
        const [quantos, bits] = repartir(codigo, c, w >>> 30);
        for (let j = quantos - 1; j >= 0; j--) {
          const v = Math.floor(w / 2 ** (j * bits)) % 2 ** bits;
          saltos.push(v >= 2 ** (bits - 1) ? v - 2 ** bits : v);
        }
      }
    }
    // O primeiro salto se refere ao bloco anterior: o valor inicial já o contém.
    const amostras = n ? [valor] : [];
    for (let i = 1; i < n; i++) amostras.push((valor += saltos[i] ?? 0));
    blocos.push({ canal, inicio, amostras });
    p = fim;
  }
  return blocos;
}

const juntar = (blocos: Bloco[]) => {
  const canais: Record<string, number[]> = {};
  for (const b of blocos) {
    const lista = (canais[b.canal] ??= []);
    for (const v of b.amostras) lista.push(v);
  }
  return canais;
};
/** As amostras de cada canal, na ordem em que vieram. */
export const lerMiniSeed = (buf: Buffer) => juntar(lerBlocos(buf));

/** Quantas diferenças cabem na palavra e com quantos bits cada uma. */
function repartir(codigo: number, c: number, dn: number): [number, number] {
  if (c === 1) return [4, 8];
  if (codigo === 10) return c === 2 ? [2, 16] : [1, 32];
  const [quantos, bits] = c === 2 ? [dn, [0, 30, 15, 10][dn]!] : [[5, 6, 7][dn], [6, 5, 4][dn]];
  if (!quantos || !bits) throw new Error("miniSEED corrompido");
  return [quantos, bits];
}

function fft(re: Float64Array, im: Float64Array) {
  const n = re.length;
  for (let i = 1, j = 0; i < n; i++) {
    let b = n >> 1;
    for (; j & b; b >>= 1) j ^= b;
    j ^= b;
    if (i < j) {
      [re[i], re[j]] = [re[j]!, re[i]!];
      [im[i], im[j]] = [im[j]!, im[i]!];
    }
  }
  for (let l = 2; l <= n; l <<= 1) {
    for (let k = 0; k < l / 2; k++) {
      const c = Math.cos((-2 * Math.PI * k) / l);
      const s = Math.sin((-2 * Math.PI * k) / l);
      for (let u = k; u < n; u += l) {
        const v = u + l / 2;
        const r = re[v]! * c - im[v]! * s;
        const q = re[v]! * s + im[v]! * c;
        re[v] = re[u]! - r;
        im[v] = im[u]! - q;
        re[u]! += r;
        im[u]! += q;
      }
    }
  }
}

const mediana = (v: number[]) => v.sort((a, b) => a - b)[v.length >> 1]!;
const N = 2048;

/** Potência por frequência. A mediana entre janelas ignora os estalos dos raios próximos. */
export function espectroDe(x: number[], taxa: number): { df: number; p: number[] } {
  const janelas: Float64Array[] = [];
  for (let a = 0; a + N <= x.length; a += N / 2) {
    let media = 0;
    for (let i = 0; i < N; i++) media += x[a + i]! / N;
    const re = new Float64Array(N);
    const im = new Float64Array(N);
    for (let i = 0; i < N; i++) re[i] = (x[a + i]! - media) * (0.5 - 0.5 * Math.cos((2 * Math.PI * i) / N));
    fft(re, im);
    janelas.push(re.slice(0, N / 2).map((r, k) => r * r + im[k]! * im[k]!));
  }
  if (janelas.length < 20) throw new Error("sinal curto demais");
  return { df: taxa / N, p: Array.from({ length: N / 2 }, (_, k) => mediana(janelas.map((j) => j[k]!))) };
}

/**
 * Tira as linhas finas das máquinas (rede elétrica e aparelhos): as batidas da Terra são morros largos. O que passa muito
 * da vizinhança de 3 Hz é linha, e some junto com as bordas dela; depois, a mediana e a média curtas alisam o resto.
 */
export function semLinhas(p: number[], df: number): number[] {
  const em = (v: number[], k: number, hz: number) => v.slice(Math.max(0, k - Math.round(hz / df)), k + Math.round(hz / df) + 1);
  const larga = p.map((_, k) => mediana(em(p, k, 1.5)));
  const linha = p.map((v, k) => v > larga[k]! * 1.6);
  const borda = Math.round(0.3 / df);
  const boa = p.map((_, k) => !linha.slice(Math.max(0, k - borda), k + borda + 1).some(Boolean));
  const cheio = p.map((v, k) => {
    if (boa[k]) return v;
    let e = k;
    let d = k;
    while (e > 0 && !boa[e]) e--;
    while (d < p.length - 1 && !boa[d]) d++;
    // A ponte liga os dois lados pela mediana de cada um, e não por um ponto só.
    const lado = (de: number, ate: number) => mediana(p.slice(Math.max(0, de), ate + 1).filter((_, i) => boa[Math.max(0, de) + i]).concat(boa[e] ? [] : [larga[k]!]));
    const pe = lado(e - borda, e) ?? larga[k]!;
    const pd = lado(d, d + borda) ?? larga[k]!;
    return pe + ((pd - pe) * (k - e)) / (d - e || 1);
  });
  const media = cheio.map((_, k) => mediana(em(cheio, k, 0.5)));
  return media.map((_, k) => em(media, k, 0.4).reduce((a, b) => a + b, 0) / em(media, k, 0.4).length);
}

/** Onde os cinco morros costumam estar, e até onde vale procurar. */
const PROCURA = [[7.7, 1.7], [14, 2], [20.3, 2.2], [26.2, 2.3], [32.4, 2.4]] as const;

/** As cinco batidas: o centro de cada morro acima do chão que liga os dois vales vizinhos. */
export function acharModos(limpo: number[], df: number): Modo[] {
  const achados = PROCURA.map(([centro, folga]): Modo => {
    const de = Math.round((centro - folga) / df);
    const ate = Math.round((centro + folga) / df);
    let topo = de;
    for (let k = de; k <= ate; k++) if (limpo[k]! > limpo[topo]!) topo = k;
    const vale = (a: number, b: number) => {
      let v = a;
      for (let k = a; k <= b; k++) if (limpo[k]! < limpo[v]!) v = k;
      return v;
    };
    const e = vale(de, topo);
    const d = vale(topo, ate);
    // Sem vale dos dois lados não há morro: só o ruído subindo ou descendo.
    if (topo - e < 0.4 / df || d - topo < 0.4 / df) return null;
    let soma = 0;
    let peso = 0;
    let alto = 0;
    for (let k = e; k <= d; k++) {
      const chao = limpo[e]! + ((limpo[d]! - limpo[e]!) * (k - e)) / (d - e);
      const h = Math.max(0, limpo[k]! - chao);
      alto = Math.max(alto, h / chao);
      soma += h * h * k;
      peso += h * h;
    }
    return alto < 0.08 || !peso ? null : { f: Math.round((soma / peso) * df * 100) / 100, a: alto };
  });
  const maior = Math.max(...achados.map((m) => m?.a ?? 0));
  return achados.map((m) => m && { f: m.f, a: Math.round((m.a / maior) * 100) / 100 });
}

/** O logaritmo do espectro em cada ponto da grade de ESPECTRO. */
const naGrade = (limpo: number[], df: number) =>
  Array.from({ length: (ESPECTRO.ate - ESPECTRO.de) / ESPECTRO.passo }, (_, i) => {
    const k = (ESPECTRO.de + (i + 0.5) * ESPECTRO.passo) / df;
    const b = Math.floor(k);
    return Math.log10(limpo[b]! + (limpo[b + 1]! - limpo[b]!) * (k - b));
  });

/** O desenho do espectro, já sem as linhas, em 0 a 255 (escala logarítmica entre o vale e o pico). */
export function desenharEspectro(limpo: number[], df: number): number[] {
  const v = naGrade(limpo, df);
  const min = Math.min(...v);
  const max = Math.max(...v);
  return v.map((x) => Math.round(((x - min) / (max - min || 1)) * 255));
}

/** Soma os dois eixos do campo (norte e leste) e tira as linhas das máquinas. Null quando o sinal não cobre `minimo` segundos. */
function limpar(canais: Record<string, number[]>, taxa: number, minimo: number) {
  const eixos = Object.values(canais).filter((x) => x.length > taxa * minimo).map((x) => espectroDe(x, taxa));
  if (!eixos.length) return null;
  const df = eixos[0]!.df;
  return { df, limpo: semLinhas(eixos[0]!.p.map((_, k) => eixos.reduce((s, e) => s + e.p[k]!, 0)), df) };
}

/** A força de cada frequência em cada cinco minutos da hora, em centésimos de logaritmo. Null onde a estação ficou muda. */
export type Coluna = number[] | null;
export const MIN_COLUNA = 5;
function colunas(blocos: Bloco[], taxa: number, inicio: number): Coluna[] {
  return Array.from({ length: 60 / MIN_COLUNA }, (_, i) => {
    const de = inicio + i * MIN_COLUNA * 60_000;
    const daqui = blocos.filter((b) => b.inicio >= de && b.inicio < de + MIN_COLUNA * 60_000);
    const l = limpar(juntar(daqui), taxa, MIN_COLUNA * 45);
    return l && naGrade(l.limpo, l.df).map((v) => Math.round(v * 100));
  });
}

/** Do arquivo da estação às cinco batidas da hora e às colunas do desenho do dia. */
export function lerHora(buf: Buffer, taxa: number, inicio: Date): { modos: Modo[]; espectro: number[]; colunas: Coluna[] } {
  const blocos = lerBlocos(buf);
  const l = limpar(juntar(blocos), taxa, 200);
  if (!l) throw new Error("a estação mandou pouco sinal");
  return { modos: acharModos(l.limpo, l.df), espectro: desenharEspectro(l.limpo, l.df), colunas: colunas(blocos, taxa, +inicio) };
}

/** A frequência de base desta leitura: a medida ou, se o ruído a cobriu, a de livro. */
export const batida = (modos: Modo[] | undefined, n = 0): number => modos?.[n]?.f ?? NOMINAIS[n]!;
