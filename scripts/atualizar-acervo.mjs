// Refaz o índice do acervo livre a partir do catálogo oficial do Projeto Gutenberg (domínio público).
//   node scripts/atualizar-acervo.mjs [pg_catalog.csv]
import { readFile, writeFile } from "node:fs/promises";
import { gunzipSync, gzipSync } from "node:zlib";

const CATALOGO = "https://www.gutenberg.org/cache/epub/feeds/pg_catalog.csv.gz";
const LINGUAS = new Set(["pt", "es", "en", "fr", "it"]);
// No Brasil a obra é livre 70 anos depois da morte de quem escreveu (e de quem traduziu).
const LIVRE_ATE = new Date().getFullYear() - 71;

const csv = process.argv[2] ? await readFile(process.argv[2], "utf8") : gunzipSync(Buffer.from(await (await fetch(CATALOGO)).arrayBuffer())).toString("utf8");
const linhas = [];
let campo = "", linha = [], aspas = false;
for (let i = 0; i < csv.length; i++) {
  const c = csv[i];
  if (aspas) { if (c === '"') { if (csv[i + 1] === '"') { campo += '"'; i++; } else aspas = false; } else campo += c; }
  else if (c === '"') aspas = true;
  else if (c === ",") { linha.push(campo); campo = ""; }
  else if (c === "\n") { linha.push(campo.replace(/\r$/, "")); linhas.push(linha); linha = []; campo = ""; }
  else campo += c;
}

function livre(nome) {
  if (/^(anonymous|unknown|various|an[oô]nimo|bible|bíblia)/i.test(nome)) return true;
  if (/BCE|\bcentury\b/.test(nome)) return true;
  const d = /(\d{3,4})?\??-(\d{3,4})?\??(?:\s*\[[^\]]+\])?$/.exec(nome.trim());
  if (!d) return false;
  if (d[2]) return Number(d[2]) <= LIVRE_ATE;
  return Boolean(d[1]) && Number(d[1]) <= 1830;
}
/** "Lopes Neto, J. Simões (João Simões), 1865-1916" → "J. Simões Lopes Neto". */
function natural(nome) {
  const s = nome.replace(/\s*\[[^\]]*\]/g, "").replace(/\s*\([^)]*\)/g, "").replace(/,\s*(?:active |approximately |-?\d|\?).*$/, "").trim();
  const [sobrenome, ...resto] = s.split(/,\s*/);
  return resto.length ? `${resto[0]} ${sobrenome}${resto[1] ? `, ${resto[1]}` : ""}` : s;
}
const limpo = (t) => t.replace(/\s+/g, " ").trim();
const saida = [];
for (const [id, tipo, , titulo, lingua, autores, assuntos, , estantes] of linhas.slice(1)) {
  if (tipo !== "Text" || !LINGUAS.has(lingua) || !titulo) continue;
  const nomes = autores.split(";").map((n) => n.trim()).filter(Boolean);
  if (!nomes.length || !nomes.filter((n) => !/\[(Illustrator|Engraver|Printer|Publisher|Photographer)\]/i.test(n)).every(livre)) continue;
  const quem = nomes.filter((n) => !/\[/.test(n)).slice(0, 2).map(natural).join(", ") || natural(nomes[0]);
  const temas = [...new Set(`${assuntos}; ${estantes.replace(/Category: /g, "")}`.split(/;| -- /).map((t) => limpo(t)).filter(Boolean))].join("; ").slice(0, 160);
  saida.push([id, lingua, limpo(titulo.replace(/\n/g, ": ")).slice(0, 180), limpo(quem).slice(0, 100), temas].map((x) => x.replace(/\t/g, " ")).join("\t"));
}
if (saida.length < 10_000) throw new Error("O catálogo veio incompleto: índice mantido.");
await writeFile(new URL("../content/acervo/gutenberg.tsv.gz", import.meta.url), gzipSync(`${saida.join("\n")}\n`, { level: 9 }));
console.log(saida.length, "livros");
