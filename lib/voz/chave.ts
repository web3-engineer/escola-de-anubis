import { createHash } from "node:crypto";

/** Quem lê: a Leda (Google) ou a voz do nosso servidor, que entra quando a Leda falha. */
export type Narrador = "leda" | "servidor";

/** Nome do MP3 no bucket: muda sozinho quando a tradução (ou a voz) muda, e o áudio velho sai na limpeza. */
export const chaveVoz = (obra: string, ancora: string, texto: string, narrador: Narrador = "leda") =>
  `${obra}/${ancora}-${createHash("sha256").update(`${texto}|${narrador}`).digest("hex").slice(0, 12)}.mp3`;
