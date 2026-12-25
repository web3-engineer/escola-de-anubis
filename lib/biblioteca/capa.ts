/** Título para a capa e a legenda: sem o original entre parênteses e sem o subtítulo (depois de dois-pontos, ponto e vírgula ou barra). */
export function tituloCurto(titulo: string): string {
  return titulo.replace(/\s*\(.*$/, "").replace(/(:|;| \/ ).*$/, "").trim();
}

/** Largura da lombada em px: cresce com as páginas, entre 18 e 44; sem páginas, 28. */
export function espessuraLombada(paginas?: number): number {
  if (!paginas) return 28;
  return Math.min(44, Math.max(18, Math.round(14 + paginas / 6)));
}
