import type { Autor } from "@/lib/forum/tipos";

export const MAX_TITULO = 100;
export const MAX_COMENTARIO = 300;
/** Quem transmite e até três convidados. */
export const MAX_CONVIDADOS = 3;
export const HORAS_MAX = 3;

export type EstadoLive = "preparando" | "ao_vivo" | "encerrada";
/** plateia → pediu (levantou a mão) ou convidado (foi chamado) → no_palco (disse sim e ligou a câmera). */
export type Palco = "plateia" | "pediu" | "convidado" | "no_palco";
export type ComentarioLive = { id: string; autor: Autor; texto: string; criado_em: string };
export type LiveVista = {
  id: string;
  dono: Autor;
  titulo: string;
  estado: EstadoLive;
  comentarios_abertos: boolean;
  gravar: boolean;
  comecou_em: string | null;
};
export type ConversaLive = { comentarios: ComentarioLive[]; fixado: ComentarioLive | null; aberta: boolean };
export type Entrada = { url: string; token: string };
export type ResumoLive = { segundos: number; pico: number; pessoas: number; comentarios: number; coracoes: number; gravando: boolean };

/** O que o servidor avisa a todos na sala. Só ele envia: ninguém fala em nome de outra pessoa. */
export type Recado =
  | { t: "comentario"; c: ComentarioLive }
  | { t: "apagado"; id: string }
  | { t: "fixado"; c: ComentarioLive | null }
  | { t: "conversa"; aberta: boolean }
  | { t: "coracoes"; n: number; de: string }
  | { t: "sem_gravacao" };

export function lerRecado(bytes: Uint8Array): Recado | null {
  try {
    const r = JSON.parse(new TextDecoder().decode(bytes)) as { t?: unknown };
    return typeof r?.t === "string" ? (r as Recado) : null;
  } catch {
    return null;
  }
}

/** Como dividir a tela conforme quantas pessoas aparecem. */
export const grade = (n: number, larga: boolean): { colunas: number; linhas: number } =>
  n <= 1 ? { colunas: 1, linhas: 1 } : n === 2 ? (larga ? { colunas: 2, linhas: 1 } : { colunas: 1, linhas: 2 }) : { colunas: 2, linhas: 2 };
