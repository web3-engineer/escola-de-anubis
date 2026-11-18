// Uso: node scripts/traduzir/aplicar.mjs <obra> <NN> <traducoes.json>
// O JSON é { "<âncora>": "<tradução>" } (fase A: todas; fase B: só as corrigidas). Grava no arquivo do capítulo.
import fs from "node:fs";
import path from "node:path";
import matter from "gray-matter";
import { aplicarTraducao, capituloParaMd } from "../../lib/traduzir/capitulo.ts";

const [obra, nn, json] = process.argv.slice(2);
if (!obra || !nn || !json) {
  console.error("Uso: node scripts/traduzir/aplicar.mjs <obra> <NN> <traducoes.json>");
  process.exit(1);
}
const alvo = path.join("content/biblioteca/textos", obra, `${nn.padStart(2, "0")}.md`);
const { data } = matter(fs.readFileSync(alvo, "utf8"));
const cap = { titulo: String(data.titulo), secoes: data.secoes.map((s) => ({ ancora: String(s.ancora), original: String(s.original ?? "").trim(), traducao: String(s.traducao ?? "").trim() })) };
// "__titulo" (opcional) traduz o título do capítulo.
const { __titulo, ...traducoes } = JSON.parse(fs.readFileSync(json, "utf8"));
const novo = aplicarTraducao(cap, traducoes);
if (typeof __titulo === "string" && __titulo.trim()) novo.titulo = __titulo.trim();
fs.writeFileSync(alvo, capituloParaMd(novo));
const faltam = novo.secoes.filter((s) => !s.traducao).map((s) => s.ancora);
console.log(`${alvo}: ${Object.keys(traducoes).length} aplicadas; faltam ${faltam.length}${faltam.length ? ` (${faltam.slice(0, 5).join(", ")}…)` : ""}.`);
