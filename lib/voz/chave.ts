import { createHash } from "node:crypto";

/** Nome do MP3 no bucket: muda sozinho quando a tradução (ou a voz) muda, e o áudio velho sai na limpeza. */
export const chaveVoz = (obra: string, ancora: string, texto: string) =>
  `${obra}/${ancora}-${createHash("sha256").update(`${texto}|leda`).digest("hex").slice(0, 12)}.mp3`;
