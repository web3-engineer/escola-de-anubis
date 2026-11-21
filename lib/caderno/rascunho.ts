/** Rascunho do caderno guardado no aparelho quando a gravação falha (sem rede). Sobe na próxima abertura. */
export type Rascunho = { id: string; dono: string; texto: string; caminho: string | null; ancora: string | null; conhecidaEm: string | null; em: number };

const PREFIXO = "anubis:caderno:rascunho:";

export function guardarRascunho(r: Rascunho) {
  try {
    localStorage.setItem(PREFIXO + r.id, JSON.stringify(r));
  } catch {
    /* sem armazenamento: nada a fazer */
  }
}

export function apagarRascunho(id: string) {
  try {
    localStorage.removeItem(PREFIXO + id);
  } catch {
    /* idem */
  }
}

/** Apaga o rascunho só se ele ainda for o texto que acabou de ser gravado (o membro pode ter seguido digitando). */
export function apagarRascunhoSe(id: string, textoGravado: string) {
  try {
    const r = JSON.parse(localStorage.getItem(PREFIXO + id) ?? "null");
    if (!r || r.texto === textoGravado) localStorage.removeItem(PREFIXO + id);
  } catch {
    apagarRascunho(id);
  }
}

const valido = (r: Partial<Rascunho> | null): r is Rascunho =>
  !!r && typeof r.id === "string" && typeof r.dono === "string" && typeof r.texto === "string" && typeof r.em === "number";

/** Rascunhos deste membro. Os de outra pessoa (aparelho compartilhado) ou sem dono são descartados, nunca enviados. */
export function lerRascunhos(dono: string): Rascunho[] {
  const lista: Rascunho[] = [];
  const descartar: string[] = [];
  try {
    for (let i = 0; i < localStorage.length; i++) {
      const chave = localStorage.key(i);
      if (!chave?.startsWith(PREFIXO)) continue;
      try {
        const r = JSON.parse(localStorage.getItem(chave) ?? "null");
        if (!valido(r) || r.dono !== dono) {
          if (r && typeof r === "object") descartar.push(chave);
          continue;
        }
        lista.push({ id: r.id, dono: r.dono, texto: r.texto, caminho: r.caminho ?? null, ancora: r.ancora ?? null, conhecidaEm: r.conhecidaEm ?? null, em: r.em });
      } catch {
        /* chave corrompida: ignora */
      }
    }
    for (const k of descartar) localStorage.removeItem(k);
  } catch {
    return [];
  }
  return lista.sort((a, b) => a.em - b.em);
}
