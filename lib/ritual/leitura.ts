import { NOME_CORPO, NOME_SIGNO } from "@/lib/astro/nomes";
import { lerCarta, lerDicionarioCeu, type Astro, type CartaTarot, type DicionarioCeu } from "@/lib/conteudo/tarot";
import type { CeuDoDia } from "./ceu";
import { tituloDaCarta } from "./titulo";

export { tituloDaCarta };

export type CartaPublica = Pick<CartaTarot, "n" | "slug" | "titulo" | "resumo" | "astro" | "regencia" | "luz" | "sombra" | "pratica" | "arte">;
export type LeituraDoDia = {
  carta: CartaPublica;
  invertida: boolean;
  frases: { lua: string; transito: string | null };
  /** Quando o astro da carta é também o do céu daquele dia. */
  encontro: string | null;
};

/** Frases do céu do dia: "Lua cheia em Touro. …" e, havendo trânsito, "Hoje Marte tensiona o seu Sol. …". */
export function frasesDoCeu(ceu: CeuDoDia, dic: DicionarioCeu): { lua: string; transito: string | null } {
  const lua = `${dic.fases[ceu.lua.fase]} em ${NOME_SIGNO[ceu.lua.signo]}. ${dic.luas[ceu.lua.signo]}`;
  const t = ceu.transito;
  if (!t) return { lua, transito: null };
  const aspecto = dic.aspectos[t.aspecto];
  const corpo = dic.corpos[t.corpo as keyof DicionarioCeu["corpos"]];
  return { lua, transito: `Hoje ${corpo} ${aspecto.verbo} ${dic.alvos[t.alvo]}. ${aspecto.tema}` };
}

const COM_ARTIGO: Partial<Record<Astro, string>> = { sol: "o Sol", lua: "a Lua" };

/** A carta e o céu do dia dizem a mesma coisa: a Lua está no signo dela, ou é o planeta dela que toca o mapa da pessoa. */
export function encontroDaCarta(astro: Astro, ceu: CeuDoDia): string | null {
  if (astro === ceu.lua.signo) return `A Lua passa por ${NOME_SIGNO[astro]}, o signo desta carta: carta e céu falam juntos.`;
  if (astro === "lua" && ceu.lua.fase === "cheia") return "A Lua, que rege esta carta, está cheia: carta e céu falam juntos.";
  if (ceu.transito && astro === ceu.transito.corpo) return `É ${COM_ARTIGO[astro] ?? NOME_CORPO[ceu.transito.corpo]}, regente desta carta, quem toca o seu mapa: carta e céu falam juntos.`;
  return null;
}

/** Só no servidor (lê os Markdown do disco). */
export function montarLeitura(t: { carta: number; invertida: boolean; ceu: CeuDoDia }): LeituraDoDia {
  const c = lerCarta(t.carta);
  if (!c) throw new Error(`Carta inexistente no baralho: ${t.carta}`);
  const { n, slug, titulo, resumo, astro, regencia, luz, sombra, pratica, arte } = c;
  return { carta: { n, slug, titulo, resumo, astro, regencia, luz, sombra, pratica, arte }, invertida: t.invertida, frases: frasesDoCeu(t.ceu, lerDicionarioCeu()), encontro: encontroDaCarta(astro, t.ceu) };
}

/** Tiragem do ritual em forma de contexto para o Oráculo (título com "invertida" e as frases do céu). Só no servidor. */
export function tiragemParaContexto(t: { carta: number; invertida: boolean; ceu: CeuDoDia }): { titulo: string; ceu: string } {
  const l = montarLeitura(t);
  return { titulo: tituloDaCarta(l.carta.titulo, l.invertida), ceu: [l.frases.lua, l.frases.transito].filter(Boolean).join(" ") };
}

/** Pergunta pré-preenchida no chat do Oráculo. Não leva dado do mapa nem da pessoa. */
export function perguntaDoRitual(titulo: string, invertida: boolean): string {
  return `Tirei ${tituloDaCarta(titulo, invertida)} na mesa do ritual. O que isso pode dizer ao meu Selo neste momento?`;
}
