import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { capituloDaAncora, lerTexto, lerVerbete } from "./carregar";

/**
 * Todo link fixo para a Biblioteca (no conteúdo em Markdown e no código) precisa apontar para um verbete,
 * uma obra, um capítulo e uma âncora que existem. Links montados com variáveis (`${...}`) ficam de fora.
 */
const RAIZ = process.cwd();
const PASTAS = ["content", "app", "components", "lib"];
const LINK = /\/biblioteca\/(v|textos)\/([a-z0-9-]+)(?:\/(\d+))?(?:#([A-Za-z0-9.\-]+))?/g;

function arquivos(dir: string): string[] {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) return arquivos(p);
    return /\.(md|ts|tsx)$/.test(e.name) && !/\.test\.tsx?$/.test(e.name) ? [p] : [];
  });
}

function linksQuebrados(): string[] {
  const erros: string[] = [];
  for (const arquivo of PASTAS.flatMap((d) => arquivos(path.join(RAIZ, d)))) {
    const texto = fs.readFileSync(arquivo, "utf8");
    for (const m of texto.matchAll(LINK)) {
      const fim = texto[m.index + m[0].length];
      if (fim === "$" || texto.slice(m.index + m[0].length, m.index + m[0].length + 2) === "${") continue; // montado com variável
      const [link, tipo, slug, cap, ancora] = m as unknown as [string, "v" | "textos", string, string | undefined, string | undefined];
      const onde = `${path.relative(RAIZ, arquivo)}: ${link}`;
      if (tipo === "v") {
        if (!lerVerbete(slug)) erros.push(`${onde} (verbete inexistente)`);
        continue;
      }
      const obra = lerTexto(slug);
      if (!obra) {
        erros.push(`${onde} (obra inexistente)`);
        continue;
      }
      if (cap && !obra.capitulos.some((c) => c.n === Number(cap))) erros.push(`${onde} (capítulo inexistente)`);
      if (ancora) {
        const n = capituloDaAncora(obra, ancora);
        if (n === null) erros.push(`${onde} (âncora inexistente)`);
        else if (cap && n !== Number(cap)) erros.push(`${onde} (âncora está no capítulo ${n})`);
      }
    }
  }
  return erros;
}

describe("links da Biblioteca", () => {
  it("todo link fixo para verbete, obra, capítulo e âncora existe", () => {
    expect(linksQuebrados()).toEqual([]);
  });
});
