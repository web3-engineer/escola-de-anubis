// Uso: node scripts/traduzir/segmentar.mjs <original-limpo.md> <obra> [--forcar]
// Lê o original limpo (capítulos marcados com "### Título" ou "### [2.III] Título") e grava
// content/biblioteca/textos/<obra>/NN.md só com o original (traducao vazia). Não sobrescreve capítulo já traduzido.
import fs from "node:fs";
import path from "node:path";
import matter from "gray-matter";
import { segmentar } from "../../lib/traduzir/limpar.ts";
import { capituloParaMd } from "../../lib/traduzir/capitulo.ts";

const [arquivo, obra, ...flags] = process.argv.slice(2);
if (!arquivo || !obra || !/^[a-z0-9-]+$/.test(obra)) {
  console.error("Uso: node scripts/traduzir/segmentar.mjs <original-limpo.md> <obra> [--forcar]");
  process.exit(1);
}
const dir = path.join("content/biblioteca/textos", obra);
fs.mkdirSync(dir, { recursive: true });
const caps = segmentar(fs.readFileSync(arquivo, "utf8"));
if (caps.length === 0) {
  console.error("Nenhum capítulo: marque cada um com uma linha '### Título'.");
  process.exit(1);
}
caps.forEach((c, i) => {
  const alvo = path.join(dir, `${String(i + 1).padStart(2, "0")}.md`);
  if (fs.existsSync(alvo) && !flags.includes("--forcar")) {
    const { data } = matter(fs.readFileSync(alvo, "utf8"));
    if ((data.secoes ?? []).some((s) => String(s.traducao ?? "").trim())) {
      console.error(`${alvo} já tem tradução; use --forcar para sobrescrever.`);
      process.exit(1);
    }
  }
  fs.writeFileSync(alvo, capituloParaMd({ titulo: c.titulo, secoes: c.secoes.map((s) => ({ ...s, traducao: "" })) }));
});
console.log(`${obra}: ${caps.length} capítulos, ${caps.reduce((n, c) => n + c.secoes.length, 0)} seções.`);
