import fs from "node:fs";
import { expect, it } from "vitest";
import { listarObras } from "@/lib/biblioteca/carregar";
import { rotaPublica } from "@/lib/rotasPublicas";
import { BIBLIOTECA, LIVRO, previa, TERRA } from "./compartilhar";

it("tudo o que se compartilha abre sem conta e tem imagem de prévia", () => {
  for (const c of [TERRA, BIBLIOTECA, ...listarObras().map(LIVRO)]) {
    expect(rotaPublica(c.caminho), c.caminho).toBe(true);
    const img = previa(c).openGraph.images[0]!.url;
    expect(fs.existsSync(`public${img}`), img).toBe(true);
    // Acima disto o WhatsApp costuma deixar a imagem de fora.
    expect(fs.statSync(`public${img}`).size, img).toBeLessThan(300_000);
  }
});
