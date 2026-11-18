/** Para onde vai um link antigo /biblioteca/textos/<obra>#<âncora>: o capítulo que contém a âncora, ou null (fica na ficha). */
export function destinoDaAncora(obra: string, hash: string, mapa: Record<string, number>): string | null {
  const ancora = decodeURIComponent(hash.replace(/^#/, ""));
  const cap = ancora ? mapa[ancora] : undefined;
  return cap ? `/biblioteca/textos/${obra}/${cap}#${ancora}` : null;
}
