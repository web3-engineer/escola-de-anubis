/** Lê o cabeçalho Range. null = o arquivo inteiro; "fora" = pedido impossível (416). O iPhone só toca vídeo com isto. */
export function lerFaixa(cabecalho: string | null, tamanho: number): { de: number; ate: number } | "fora" | null {
  const m = cabecalho?.match(/^bytes=(\d*)-(\d*)$/);
  if (!m || (!m[1] && !m[2])) return null;
  if (!m[1]) {
    const n = Number(m[2]);
    return n === 0 || tamanho === 0 ? "fora" : { de: Math.max(0, tamanho - n), ate: tamanho - 1 };
  }
  const de = Number(m[1]);
  const ate = m[2] ? Math.min(Number(m[2]), tamanho - 1) : tamanho - 1;
  return de >= tamanho || de > ate ? "fora" : { de, ate };
}
