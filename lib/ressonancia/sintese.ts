import type { Nota, Partitura } from "./musica";

/** Toca a partitura: só somas de ondas, sem nenhuma gravação. Devolve estéreo intercalado, em 32 bits. */
export const TAXA_SOM = 44100;
/** Volume médio de todas as faixas (valor eficaz): baixo o bastante para ficar atrás da leitura. */
const VOLUME = 0.085;
const SR = TAXA_SOM;
const VOLTA = 2 * Math.PI;

/** Ruído que se repete igual: a mesma partitura dá sempre o mesmo som. */
function ruido(semente: number) {
  let s = semente | 1;
  return () => {
    s ^= s << 13;
    s ^= s >>> 17;
    s ^= s << 5;
    return (s >>> 0) / 2147483648 - 1;
  };
}

type Mesa = { seco: [Float32Array, Float32Array]; sala: [Float32Array, Float32Array]; n: number };

function por(m: Mesa, x: Float32Array, t: number, ganho: number, lado: number, sala: number) {
  const i0 = Math.round(t * SR);
  const n = Math.min(x.length, m.n - i0);
  const lados = [Math.cos(((lado + 1) * Math.PI) / 4) * ganho, Math.sin(((lado + 1) * Math.PI) / 4) * ganho];
  for (const c of [0, 1] as const) {
    const a = m.seco[c];
    const b = m.sala[c];
    const g = lados[c]!;
    for (let i = 0; i < n; i++) {
      const v = x[i]! * g;
      a[i0 + i]! += v * (1 - sala);
      b[i0 + i]! += v * sala;
    }
  }
}

/** Soma uma senoide que decai, por rotação (sem chamar Math.sin a cada amostra). */
function onda(x: Float32Array, hz: number, forca: number, queda: number, fase = 0) {
  if (hz > 12000) return;
  const w = (VOLTA * hz) / SR;
  const r = Math.exp(-queda / SR);
  const c = Math.cos(w) * r;
  const s = Math.sin(w) * r;
  let a = Math.cos(fase) * forca;
  let b = Math.sin(fase) * forca;
  // Depois de 100 dB de queda ninguém ouve, e números minúsculos deixam a conta lenta.
  const fim = queda ? Math.min(x.length, Math.ceil((11.5 / queda) * SR)) : x.length;
  for (let i = 0; i < fim; i++) {
    x[i]! += b;
    const na = a * c - b * s;
    b = a * s + b * c;
    a = na;
  }
}

/** O mesmo acorde volta muitas vezes: a onda de cada nota, e o volume que as quatro notas dividem, são feitos uma vez só. */
type Moldes = Map<string, Float32Array>;
function molde(m: Moldes, chave: string, fazer: () => Float32Array) {
  let x = m.get(chave);
  if (!x) m.set(chave, (x = fazer()));
  return x;
}

function colchao(m: Mesa, n: Nota, pulso: number, ondas: Moldes, volumes: Moldes) {
  const dura = n.dura + 4;
  const len = Math.round(dura * SR);
  if (!volumes.has(String(n.t))) volumes.clear();
  const volume = molde(volumes, String(n.t), () => {
    const v = new Float32Array(len);
    for (let i = 0; i < len; i++) {
      const t = i / SR;
      const sobe = Math.min(1, t / 2.6);
      const desce = Math.min(1, (dura - t) / 4);
      // A batida da Terra, na velocidade real dela, treme de leve dentro do acorde.
      v[i] = sobe * Math.sqrt(sobe) * desce * Math.sqrt(desce) * (1 - 0.16 * (0.5 - 0.5 * Math.cos(VOLTA * pulso * (n.t + t))));
    }
    return v;
  });
  const x = new Float32Array(len);
  for (const [lado, desafina] of [[-0.6, 0.9975], [0, 1], [0.6, 1.0027]] as const) {
    const base = molde(ondas, `${n.hz * desafina}:${len}`, () => {
      const o = new Float32Array(len);
      for (let h = 1; h <= 7; h++) onda(o, n.hz * desafina * h, 1 / h ** (h > 2 ? 2.1 : 1.7), 0, h * 1.7 + lado);
      return o;
    });
    for (let i = 0; i < len; i++) x[i] = base[i]! * volume[i]!;
    por(m, x, n.t, 0.032 * n.forca, entre(n.lado + lado), 0.5);
  }
}
const entre = (v: number) => Math.min(1, Math.max(-1, v));

function harpa(m: Mesa, n: Nota) {
  const x = new Float32Array(Math.round(n.dura * SR));
  for (let h = 1; h <= 9; h++) onda(x, n.hz * h * Math.sqrt(1 + 0.0004 * h * h), 1 / h ** (1.9 - 0.45 * n.forca), 0.9 + 0.75 * h + n.hz / 700);
  suavizar(x, 0.005, 0.4);
  por(m, x, n.t, 0.18 * n.forca, n.lado, 0.42);
}

/** O sino da Escola: as cinco ressonâncias medidas, cada uma com a sua força. `hz` aqui é quanto o sino inteiro sobe. */
function sino(m: Mesa, n: Nota, parciais: [number, number][]) {
  const x = new Float32Array(Math.round(n.dura * SR));
  parciais.forEach(([hz, a], i) => {
    onda(x, hz * n.hz, a / (1 + i * 0.5), 0.55 + i * 0.35);
    onda(x, hz * n.hz * 1.003, (a * 0.5) / (1 + i * 0.5), 0.6 + i * 0.4, 1);
  });
  suavizar(x, 0.004, 1);
  por(m, x, n.t, 0.09 * n.forca, n.lado, 0.6);
}

function coracao(m: Mesa, n: Nota) {
  const x = new Float32Array(Math.round(n.dura * SR));
  let fase = 0;
  for (let i = 0; i < x.length; i++) {
    const t = i / SR;
    fase += (VOLTA * n.hz * (1 + 0.9 * Math.exp(-t * 34))) / SR;
    // O terceiro som é o toque da pele do tambor: é ele que se ouve num alto-falante pequeno.
    x[i] = Math.sin(fase) * Math.exp(-t * 9) + 0.25 * Math.sin(2 * fase) * Math.exp(-t * 22) + 0.22 * Math.sin(5 * fase) * Math.exp(-t * 26);
  }
  suavizar(x, 0.004, 0.1);
  por(m, x, n.t, 0.3 * n.forca, 0, 0.12);
}

/** Flauta de cana: o tom, um pouco de sopro em volta dele e o tremor que chega depois do ataque. */
function ney(m: Mesa, n: Nota, chiado: () => number) {
  const dura = n.dura + 0.35;
  const x = new Float32Array(Math.round(dura * SR));
  let fase = 0;
  let [b1, b2] = [0, 0];
  const k = 2 * Math.sin((Math.PI * Math.min(n.hz * 2, 6000)) / SR);
  for (let i = 0; i < x.length; i++) {
    const t = i / SR;
    const vibrato = 0.0055 * Math.min(1, Math.max(0, (t - 0.45) / 0.9)) * Math.sin(VOLTA * 4.8 * t);
    fase += (VOLTA * n.hz * (1 + vibrato - 0.018 * Math.exp(-t * 16))) / SR;
    b1 += k * b2;
    b2 += k * (chiado() - b1 - 0.55 * b2);
    const env = Math.min(1, t / 0.14) * Math.min(1, (dura - t) / 0.42);
    x[i] = env * (Math.sin(fase) + 0.28 * Math.sin(2 * fase) + 0.1 * Math.sin(3 * fase) + 0.09 * b1 * (1 + 2 * Math.exp(-t * 9)));
  }
  por(m, x, n.t, 0.085 * n.forca, n.lado, 0.55);
}

function bordao(m: Mesa, n: Nota) {
  const x = new Float32Array(Math.round(n.dura * SR));
  onda(x, n.hz, 1, 0);
  onda(x, n.hz * 1.5, 0.35, 0, 1);
  onda(x, n.hz * 2, 0.22, 0, 2);
  for (let i = 0; i < x.length; i++) x[i]! *= 0.78 + 0.22 * Math.sin((VOLTA * i) / SR / 17);
  por(m, x, n.t, 0.06 * n.forca, 0, 0.1);
}

/** Um trovão longe, sem susto: sobe devagar. */
function trovao(m: Mesa, n: Nota, chiado: () => number) {
  const x = new Float32Array(Math.round(n.dura * SR));
  let [a, b, c] = [0, 0, 0];
  for (let i = 0; i < x.length; i++) {
    const t = i / SR;
    a += 0.012 * (chiado() - a);
    b += 0.012 * (a - b);
    if (i % 64 === 0) c += 0.02 * (chiado() - c);
    x[i] = b * (1 + 5 * c) * Math.min(1, t / 1.8) * Math.exp(-Math.max(0, t - 1.8) / 2.2) * Math.min(1, (n.dura - t) / 1);
  }
  por(m, x, n.t, 1.3 * n.forca, n.lado, 0.5);
}

function suavizar(x: Float32Array, entra: number, sai: number) {
  const a = Math.round(entra * SR);
  const b = Math.min(x.length, Math.round(sai * SR));
  for (let i = 0; i < a; i++) x[i]! *= i / a;
  for (let i = 0; i < b; i++) x[x.length - 1 - i]! *= i / b;
}

/** Uma sala grande e escura: oito ecos que se alimentam uns dos outros e perdem o brilho a cada volta. */
function sala(m: Mesa) {
  const tempos = [1687, 1931, 2203, 2521, 2843, 3203, 3613, 4001];
  const linhas = tempos.map((t) => new Float32Array(t));
  const baixa = new Float64Array(8);
  const perda = tempos.map((t) => 10 ** ((-3 * t) / SR / 4.6));
  const v = new Float64Array(8);
  for (let i = 0; i < m.n; i++) {
    const [e, d] = [m.sala[0][i]!, m.sala[1][i]!];
    let soma = 0;
    for (let k = 0; k < 8; k++) {
      baixa[k]! += 0.42 * (linhas[k]![i % tempos[k]!]! - baixa[k]!);
      v[k] = baixa[k]! * perda[k]!;
      soma += v[k]!;
    }
    for (let k = 0; k < 8; k++) linhas[k]![i % tempos[k]!] = v[k]! - soma / 4 + (k % 2 ? d : e);
    m.seco[0][i]! += 0.62 * (v[0]! + v[2]! - v[4]! + v[6]!);
    m.seco[1][i]! += 0.62 * (v[1]! - v[3]! + v[5]! + v[7]!);
  }
}

export function tocar(p: Partitura): Float32Array {
  const n = p.dura * SR;
  const novo = (): [Float32Array, Float32Array] => [new Float32Array(n), new Float32Array(n)];
  const m: Mesa = { seco: novo(), sala: novo(), n };
  const chiado = ruido(p.id + 1951);
  const ondas: Moldes = new Map();
  const volumes: Moldes = new Map();
  for (const nota of p.notas) {
    if (nota.som === "colchao") colchao(m, nota, p.f1, ondas, volumes);
    else if (nota.som === "harpa") harpa(m, nota);
    else if (nota.som === "sino") sino(m, nota, p.parciais);
    else if (nota.som === "coracao") coracao(m, nota);
    else if (nota.som === "ney") ney(m, nota, chiado);
    else if (nota.som === "bordao") bordao(m, nota);
    else trovao(m, nota, chiado);
  }
  sala(m);
  // Entra e sai em silêncio: uma faixa passa para a outra sem emenda. Todas ficam com o mesmo volume médio.
  let soma = 0;
  for (let i = 10 * SR; i < n - 10 * SR; i++) soma += m.seco[0][i]! ** 2 + m.seco[1][i]! ** 2;
  const ganho = VOLUME / Math.sqrt(soma / (2 * (n - 20 * SR)) || 1);
  const saida = new Float32Array(n * 2);
  for (let i = 0; i < n; i++) {
    const t = i / SR;
    const g = ganho * Math.min(1, t / 4) ** 1.5 * Math.min(1, (p.dura - t) / 7) ** 1.6;
    for (const c of [0, 1] as const) {
      const x = m.seco[c][i]! * g;
      const a = Math.abs(x);
      // Só os picos raros são dobrados para dentro, sem estalo.
      saida[2 * i + c] = a < 0.6 ? x : Math.sign(x) * (0.6 + 0.25 * Math.tanh((a - 0.6) / 0.25));
    }
  }
  return saida;
}
