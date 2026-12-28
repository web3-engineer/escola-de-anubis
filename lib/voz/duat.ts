import { textoParaFala } from "./texto";

/**
 * A voz "Anúbis Duat" soa num salão: cada fala do motor termina com uma cauda de eco (voz/efeito.py).
 * Aqui o texto vai em pedaços curtos, porque ela demora mais para ficar pronta, e na emenda as caudas se sobrepõem:
 * a fala seguinte entra na pausa certa, com o eco da anterior ainda soando.
 */
export const CAUDA = 2.6;
/** Depois da última fala fica só isto: é a pausa até o trecho seguinte, que toca logo em seguida. */
export const FIM = 1.3;
export const PEDACO_DUAT = 450;
const PAUSA_FRASE = 0.75;
const PAUSA_PARAGRAFO = 1.3;
/** Só quando uma frase enorme precisa ser cortada no meio. */
const PAUSA_CORTE = 0.25;

/** Um pedaço para o motor (uma frase por linha; linha vazia entre parágrafos) e a pausa, em segundos, depois dele. */
export type Parte = { texto: string; pausa: number };

const ABREVIACAO = /(?:^|[\s(“"])(?:\p{L}|srs?|sras?|drs?|dras?|profs?|profa|sto|sta|vol|cap|caps|pág|págs|pp|ed|séc|sécs|fig|cf|núm|art|aprox|a\.\s?C|d\.\s?C)\.$/iu;

/** As frases de um parágrafo. Abreviação ("Dr."), inicial ("S. L.") e número de lista ("1.") não fecham frase. */
function frases(paragrafo: string): string[] {
  const lista: string[] = [];
  let inicio = 0;
  for (const m of paragrafo.matchAll(/[.!?…]+["”’)»\]]*\s+(?=["“‘(«[—–-]?\s?[\p{Lu}\p{N}])/gu)) {
    const ate = paragrafo.slice(inicio, m.index + m[0].length).trim();
    if (/^["“(]?\d+\.$/.test(ate) || ABREVIACAO.test(ate)) continue;
    lista.push(ate);
    inicio = m.index + m[0].length;
  }
  const resto = paragrafo.slice(inicio).trim();
  return resto ? [...lista, resto] : lista;
}

/** Corta uma frase maior que o limite na última vírgula que couber; sem vírgula, no último espaço. */
function cortar(frase: string): string[] {
  const cortes: string[] = [];
  let f = frase;
  while (f.length > PEDACO_DUAT) {
    const janela = f.slice(0, PEDACO_DUAT);
    const virgula = Math.max(...[", ", "; ", ": "].map((s) => janela.lastIndexOf(s))) + 1;
    const i = virgula > PEDACO_DUAT / 3 ? virgula : janela.lastIndexOf(" ") > 0 ? janela.lastIndexOf(" ") : PEDACO_DUAT;
    cortes.push(f.slice(0, i).trim());
    f = f.slice(i).trim();
  }
  return f ? [...cortes, f] : cortes;
}

export function partesDaFala(texto: string): Parte[] {
  const partes: Parte[] = [];
  for (const p of texto.split(/\n\s*\n/)) {
    const fala = textoParaFala(p);
    if (!/[\p{L}\p{N}]/u.test(fala)) continue;
    for (const frase of frases(fala)) {
      const cortes = cortar(frase);
      for (const [i, c] of cortes.entries()) {
        const atual = partes.at(-1);
        const pausa = i < cortes.length - 1 ? PAUSA_CORTE : PAUSA_FRASE;
        const junta = atual?.pausa === PAUSA_PARAGRAFO ? "\n\n" : "\n";
        // Dentro do pedaço o motor só conhece a pausa de frase e a de parágrafo: um corte no meio da frase abre outro.
        if (atual && atual.pausa !== PAUSA_CORTE && atual.texto.length + junta.length + c.length <= PEDACO_DUAT) {
          atual.texto += junta + c;
          atual.pausa = pausa;
        } else partes.push({ texto: c, pausa });
      }
    }
    partes.at(-1)!.pausa = PAUSA_PARAGRAFO;
  }
  return partes;
}

function inteiro(som: Float32Array): Int16Array {
  const s = new Int16Array(som.length);
  for (let i = 0; i < s.length; i++) s[i] = Math.max(-32768, Math.min(32767, Math.round(som[i]!)));
  return s;
}

/** Junta as falas do motor: soma a cauda de cada uma ao começo das seguintes e deixa o fim sumir devagar. */
export function emendar(partes: { pcm: Int16Array; pausa: number }[], taxa: number, canais: number): Int16Array[] {
  const saida: Int16Array[] = [];
  /** O eco que ainda soa, contado a partir do fim da última fala. */
  let eco = new Float32Array(0);
  let pausa = 0;
  for (const p of partes) {
    const espera = Math.round(pausa * taxa) * canais;
    if (espera) {
      const vao = new Float32Array(espera);
      vao.set(eco.subarray(0, espera));
      saida.push(inteiro(vao));
    }
    const som = new Float32Array(p.pcm);
    for (let i = espera; i < eco.length && i - espera < som.length; i++) som[i - espera]! += eco[i]!;
    const fala = Math.max(0, som.length - Math.round(CAUDA * taxa) * canais);
    saida.push(inteiro(som.subarray(0, fala)));
    eco = som.slice(fala);
    pausa = p.pausa;
  }
  const fim = Math.min(eco.length, Math.round(FIM * taxa) * canais);
  const some = Math.round(0.6 * taxa) * canais;
  saida.push(inteiro(eco.subarray(0, fim).map((x, i) => x * Math.min(1, (fim - i) / some) ** 2)));
  return saida;
}
