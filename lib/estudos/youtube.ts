import { XMLParser, XMLValidator } from "fast-xml-parser";

export const CANAL_ID = "UCd0BWkjF3al5i0E3OE0dCRw";
export const CANAL_URL = "https://www.youtube.com/@E.Anubis";
export type Video = { id: string; titulo: string; publicado: string };
const ID = /^[A-Za-z0-9_-]{11}$/;

/** Aceita somente URLs oficiais e extrai um ID seguro para o player. */
export function idYoutube(valor: string): string | null {
  try {
    const u = new URL(valor.trim());
    if (u.protocol !== "https:") return null;
    const host = u.hostname.toLowerCase();
    let id: string | null = null;
    if (host === "youtu.be") id = u.pathname.split("/")[1] ?? null;
    if (["youtube.com", "www.youtube.com", "m.youtube.com"].includes(host)) {
      id = u.pathname === "/watch" ? u.searchParams.get("v") : /^\/(?:live|embed|shorts)\/([^/]+)\/?$/.exec(u.pathname)?.[1] ?? null;
    }
    return id && ID.test(id) ? id : null;
  } catch { return null; }
}

export function lerFeed(xml: string): Video[] {
  if (XMLValidator.validate(xml) !== true) throw new Error("Feed inválido");
  const parsed = new XMLParser({ processEntities: true }).parse(xml);
  const entries = parsed?.feed?.entry;
  return (Array.isArray(entries) ? entries : entries ? [entries] : []).flatMap((e: Record<string, unknown>) => {
    const id = String(e["yt:videoId"] ?? "");
    const titulo = String(e.title ?? "").trim();
    const publicado = String(e.published ?? "");
    return ID.test(id) && titulo && !Number.isNaN(Date.parse(publicado)) ? [{ id, titulo, publicado }] : [];
  });
}

/** Título para a lista do Fórum: sem hashtags, @canal, chamadas de inscrição e símbolos soltos. Sobrando nada, um título neutro. */
export function tituloLimpo(titulo: string): string {
  const limpo = titulo
    .replace(/#[\p{L}\p{N}_]+/gu, " ")
    .replace(/@[\w.]+/g, " ")
    .replace(/\binscreva-se( em nosso canal)?\b/giu, " ")
    .replace(/(^|\s)(\/\/|[_|•·]+)(?=\s|$)/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .replace(/^[\s\-–—:,.]+|[\s\-–—:,]+$/g, "");
  return /[\p{L}\p{N}]/u.test(limpo) ? limpo : "Vídeo do canal";
}
