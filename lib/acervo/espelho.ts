/** Espelho oficial, feito para programas: o site principal do Projeto Gutenberg é só para pessoas. */
const ESPELHO = "https://gutenberg.pglaf.org/cache/epub";
const MAX = 25 * 1024 * 1024;
/** O espelho é lento (uns 70 KB por segundo): o que corta a espera é o silêncio, não o tamanho do livro. */
const SILENCIO = 30_000;

export type LivroVindo = { fluxo: ReadableStream<Uint8Array<ArrayBuffer>>; tamanho: number | null };

/**
 * Abre o EPUB no espelho e o entrega aos poucos, enquanto chega. `aoTerminar` recebe o arquivo só se ele veio inteiro.
 * null = o livro não tem uma versão que sirva.
 */
export async function abrirNoEspelho(id: string, aoTerminar: (inteiro: Buffer) => Promise<void>, { buscar = fetch as typeof fetch, silencio = SILENCIO } = {}): Promise<LivroVindo | null> {
  for (const nome of [`pg${id}.epub`, `pg${id}-images-3.epub`]) {
    const corte = new AbortController();
    let relogio: ReturnType<typeof setTimeout> | undefined;
    const esperar = () => { clearTimeout(relogio); relogio = setTimeout(() => corte.abort(new Error("o espelho parou de responder")), silencio); };
    const parar = () => { clearTimeout(relogio); corte.abort(); };
    esperar();
    try {
      const r = await buscar(`${ESPELHO}/${id}/${nome}`, { signal: corte.signal, headers: { "User-Agent": "biblioteca-escolar/1.0" } });
      if (r.status === 404) { parar(); continue; }
      if (!r.ok || !r.body) throw new Error(`acervo_http_${r.status}`);
      const tamanho = Number(r.headers.get("content-length")) || null;
      if (tamanho && tamanho > MAX) { parar(); return null; }
      const leitor = r.body.getReader() as ReadableStreamDefaultReader<Uint8Array<ArrayBuffer>>;
      const partes: Uint8Array[] = [];
      let total = 0;
      const proxima = async () => {
        esperar();
        const p = await leitor.read();
        if (p.done) {
          clearTimeout(relogio);
          if (tamanho && total !== tamanho) throw new Error("o livro veio pela metade");
          return null;
        }
        total += p.value.length;
        if (total > MAX) throw new Error("livro grande demais");
        partes.push(p.value);
        return p.value;
      };
      // Só responde depois de ver que é mesmo um EPUB (um ZIP começa com "PK").
      let inicio = await proxima();
      while (inicio && total < 2) inicio = await proxima();
      const cabeca = Buffer.concat(partes);
      if (cabeca.subarray(0, 2).toString("latin1") !== "PK") { parar(); continue; }
      let primeiro: Uint8Array<ArrayBuffer> | null = new Uint8Array(cabeca);
      return {
        tamanho,
        fluxo: new ReadableStream({
          async pull(c) {
            if (primeiro) { c.enqueue(primeiro); primeiro = null; return; }
            try {
              const parte = await proxima();
              if (parte) return c.enqueue(parte);
              await aoTerminar(Buffer.concat(partes)).catch(() => {});
              c.close();
            } catch (e) {
              parar();
              console.error("[acervo]", e instanceof Error ? e.message : "falha");
              c.error(e);
            }
          },
          cancel: parar,
        }),
      };
    } catch (e) {
      parar();
      throw e;
    }
  }
  return null;
}
