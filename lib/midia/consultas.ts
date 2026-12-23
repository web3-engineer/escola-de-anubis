import "server-only";
import { urlMidia } from "./assinar";
import type { EstadoMidia, MidiaPronta, TipoMidia } from "./regras";

export type LinhaMidia = { id: string; dono: string; tipo: TipoMidia; estado: string; duracao: number | null; largura: number | null; altura: number | null; onda: number[] | null; erro?: string | null };
export const CAMPOS_MIDIA = "id, dono, tipo, estado, duracao, largura, altura, onda";

/** Só para linhas que o banco deixou a pessoa ler. */
export const prontaParaTela = (m: LinhaMidia): MidiaPronta => ({
  id: m.id,
  tipo: m.tipo,
  url: urlMidia(m.dono, m.id, m.tipo === "video" ? "video.mp4" : "audio.m4a"),
  capa: m.tipo === "video" ? urlMidia(m.dono, m.id, "capa.jpg") : null,
  duracao: m.duracao ?? 0,
  proporcao: m.largura && m.altura ? m.largura / m.altura : null,
  onda: m.onda ?? [],
});
export const estadoParaTela = (m: LinhaMidia): EstadoMidia =>
  m.estado === "pronta" ? { estado: "pronta", midia: prontaParaTela(m) } : { estado: m.estado as "subindo" | "preparando" | "falhou", ...(m.erro ? { erro: m.erro } : {}) };
