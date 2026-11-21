/** Rascunho do caderno guardado no aparelho quando a gravação falha (sem rede). Sobe na próxima abertura. */
export type Rascunho = { id: string; texto: string; caminho: string | null; ancora: string | null; conhecidaEm: string | null; em: number };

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

const valido = (r: Partial<Rascunho> | null): r is Rascunho =>
  !!r && typeof r.id === "string" && typeof r.texto === "string" && typeof r.em === "number";

export function lerRascunhos(): Rascunho[] {
  const lista: Rascunho[] = [];
  try {
    for (let i = 0; i < localStorage.length; i++) {
      const chave = localStorage.key(i);
      if (!chave?.startsWith(PREFIXO)) continue;
      try {
        const r = JSON.parse(localStorage.getItem(chave) ?? "null");
        if (valido(r)) lista.push({ id: r.id, texto: r.texto, caminho: r.caminho ?? null, ancora: r.ancora ?? null, conhecidaEm: r.conhecidaEm ?? null, em: r.em });
      } catch {
        /* chave corrompida: ignora */
      }
    }
  } catch {
    return [];
  }
  return lista.sort((a, b) => a.em - b.em);
}
