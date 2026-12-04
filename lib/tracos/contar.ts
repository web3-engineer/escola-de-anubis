/** Tipos de campo em que a pessoa escreve letra a letra. */
const TEXTO = new Set(["text", "password", "search", "email", "tel", "url"]);
/** Campos de data/hora preenchidos valem alguns traços de uma vez. */
const DATA = new Set(["date", "time", "datetime-local", "month"]);
const VALOR_DATA = 4;

/**
 * Quantas letras a pessoa já escreveu nos campos dentro de `raiz`: soma o comprimento dos campos de texto e áreas de
 * texto habilitados; data/hora preenchida vale 4. Campos ocultos, caixas de marcar, botões e desabilitados não contam.
 */
export function contarLetras(raiz: HTMLElement): number {
  let total = 0;
  for (const el of raiz.querySelectorAll<HTMLInputElement | HTMLTextAreaElement>("input, textarea")) {
    if (el.disabled) continue;
    if (el instanceof HTMLTextAreaElement) {
      total += el.value.length;
      continue;
    }
    const tipo = (el.getAttribute("type") ?? "text").toLowerCase();
    if (TEXTO.has(tipo)) total += el.value.length;
    else if (DATA.has(tipo) && el.value) total += VALOR_DATA;
  }
  return total;
}
