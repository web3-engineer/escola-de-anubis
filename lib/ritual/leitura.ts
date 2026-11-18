import { NOME_SIGNO } from "@/lib/astro/nomes";
import { lerCarta, lerDicionarioCeu, type CartaTarot, type DicionarioCeu } from "@/lib/conteudo/tarot";
import type { CeuDoDia } from "./ceu";
import { tituloDaCarta } from "./titulo";

export { tituloDaCarta };

export type CartaPublica = Pick<CartaTarot, "n" | "slug" | "titulo" | "resumo" | "luz" | "sombra" | "pratica" | "arte">;
export type LeituraDoDia = { carta: CartaPublica; invertida: boolean; frases: { lua: string; transito: string | null } };

/** Frases do céu do dia: "Lua cheia em Touro. …" e, havendo trânsito, "Hoje Marte tensiona o seu Sol. …". */
export function frasesDoCeu(ceu: CeuDoDia, dic: DicionarioCeu): { lua: string; transito: string | null } {
  const lua = `${dic.fases[ceu.lua.fase]} em ${NOME_SIGNO[ceu.lua.signo]}. ${dic.luas[ceu.lua.signo]}`;
  const t = ceu.transito;
  if (!t) return { lua, transito: null };
  const aspecto = dic.aspectos[t.aspecto];
  const corpo = dic.corpos[t.corpo as keyof DicionarioCeu["corpos"]];
  return { lua, transito: `Hoje ${corpo} ${aspecto.verbo} ${dic.alvos[t.alvo]}. ${aspecto.tema}` };
}

/** Só no servidor (lê os Markdown do disco). */
export function montarLeitura(t: { carta: number; invertida: boolean; ceu: CeuDoDia }): LeituraDoDia {
  const c = lerCarta(t.carta);
  if (!c) throw new Error(`Carta inexistente no baralho: ${t.carta}`);
  const { n, slug, titulo, resumo, luz, sombra, pratica, arte } = c;
  return { carta: { n, slug, titulo, resumo, luz, sombra, pratica, arte }, invertida: t.invertida, frases: frasesDoCeu(t.ceu, lerDicionarioCeu()) };
}

/** Tiragem do ritual em forma de contexto para o Oráculo (título com "invertida" e as frases do céu). Só no servidor. */
export function tiragemParaContexto(t: { carta: number; invertida: boolean; ceu: CeuDoDia }): { titulo: string; ceu: string } {
  const l = montarLeitura(t);
  return { titulo: tituloDaCarta(l.carta.titulo, l.invertida), ceu: [l.frases.lua, l.frases.transito].filter(Boolean).join(" ") };
}

/** Pergunta pré-preenchida no chat do Oráculo. Não leva dado do mapa nem da pessoa. */
export function perguntaDoRitual(titulo: string, invertida: boolean): string {
  return `Tirei ${tituloDaCarta(titulo, invertida)} no ritual de hoje. O que isso pode dizer ao meu Selo neste momento?`;
}
