/** "A Torre" ou "A Torre, invertida". Puro: pode ser importado por componentes de cliente. */
export function tituloDaCarta(titulo: string, invertida: boolean): string {
  return invertida ? `${titulo}, invertida` : titulo;
}
