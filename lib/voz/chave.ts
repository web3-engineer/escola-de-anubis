import { createHash } from "node:crypto";
import type { VozId } from "./vozes";

/** Nome do MP3 no disco: muda sozinho quando o texto ou a voz mudam, e o áudio velho sai na limpeza. */
export const chaveVoz = (obra: string, ancora: string, texto: string, voz: VozId) =>
  `${obra}/${ancora}-${createHash("sha256").update(`${texto}|${voz}`).digest("hex").slice(0, 12)}.mp3`;
