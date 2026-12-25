/**
 * As imagens que aparecem na conversa quando se cola um link da Escola (lib/compartilhar.ts): a Terra, a Biblioteca e cada livro.
 * Rode de novo ao pôr um livro na estante. Uso: node scripts/gerar-previas.mjs (precisa do Google Chrome)
 */
import { execFile } from "node:child_process";
import { mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { promisify } from "node:util";
import matter from "gray-matter";
import sharp from "sharp";

const CHROME = process.env.CHROME ?? "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
const RAIZ = "content/biblioteca/textos";
const rodar = promisify(execFile);
const limpo = (t) => String(t).replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`);
const img = (p) => `file://${path.resolve("public" + p)}`;
const curto = (t) => t.split(" (")[0].split(":")[0].trim();

const livros = readdirSync(RAIZ).map((obra) => ({ obra, ...matter(readFileSync(`${RAIZ}/${obra}/obra.md`, "utf8")).data }));
/** A capa da edição ou, sem ela, um pano da cor do livro com o nome em ouro. */
const capa = (l, larg) => `<div class="capa" style="width:${larg}px;height:${larg * 1.4}px;background:${l.capaCor ?? "#3a2a2a"}">${l.capa ? `<img src="${img(l.capa)}">` : ""}${!l.capa || l.capaTitulo ? `<div class="pano" style="font-size:${larg * 0.095}px"><b>${limpo(curto(l.titulo))}</b><span>${limpo(l.autor.split(" (")[0])}</span></div>` : ""}</div>`;
const pagina = (corpo) => `<!doctype html><meta charset="utf-8"><link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Cinzel:wght@500;600&family=Cormorant+Garamond:wght@500&display=block"><style>
*{box-sizing:border-box;margin:0}body{width:1200px;height:630px;overflow:hidden;color:#f0e4c9;font-family:"Cormorant Garamond";background:radial-gradient(60% 90% at 24% 40%,#4a2a14,transparent 70%),radial-gradient(60% 80% at 90% 90%,#2c1a3a,transparent 70%),#0b0707}
h1{font:600 66px/1.08 Cinzel;color:#e9c983;text-wrap:balance}p{font-size:38px;line-height:1.2;margin-top:20px;text-wrap:balance}
.marca{position:absolute;right:64px;bottom:44px;display:flex;align-items:center;gap:16px;font:500 24px Cinzel;color:#e9c983}.marca img{height:62px}
.capa{position:relative;flex:none;overflow:hidden;border-radius:4px 9px 9px 4px;box-shadow:0 34px 60px rgb(0 0 0/.65),inset 9px 0 14px -6px rgb(0 0 0/.55)}.capa>img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}
.pano{position:absolute;inset:7%;padding:14% 8%;border:2px solid #d9b469;outline:1px solid #d9b46988;outline-offset:-9px;display:flex;flex-direction:column;justify-content:space-between;text-align:center;color:#ecca86;font-family:Cinzel;line-height:1.2}.pano span{font-size:.72em}
</style>${corpo}<div class="marca"><img src="${img("/marca/logo.webp")}">Escola de Anúbis</div>`;

const cartoes = {
  terra: pagina(`<img src="${img("/arte/cartoes/terra.webp")}" style="position:absolute;left:-150px;top:0;height:630px;-webkit-mask:radial-gradient(circle at 50% 50%,#000 52%,transparent 71%)"><div style="position:absolute;left:640px;top:150px;width:500px"><h1>O coração da Terra</h1><p>Escute a música que a Terra está fazendo agora.</p></div>`),
  livros: pagina(`<div style="position:absolute;left:64px;top:56px;display:flex;gap:26px">${["ecos-da-gnose-01", "kybalion", "numeros-westcott", "textos-taoistas", "ecos-da-gnose-02"].map((o) => capa(livros.find((l) => l.obra === o), 193)).join("")}</div><div style="position:absolute;left:64px;top:392px;width:780px"><h1>Biblioteca</h1><p>Livros raros da Tradição, em português. Escolha um e comece a ler.</p></div>`),
  ...Object.fromEntries(livros.map((l) => [l.obra, pagina(`<div style="position:absolute;left:84px;top:76px">${capa(l, 341)}</div><div style="position:absolute;left:500px;top:96px;width:630px"><h1 style="font-size:${curto(l.titulo).length > 30 ? 50 : 66}px">${limpo(curto(l.titulo))}</h1><p>${limpo(l.autor)}</p><p style="font-size:32px;color:#d8c7a3">Comece a ler agora, sem conta.</p></div>`)])),
};

mkdirSync("public/previas", { recursive: true });
const tmp = mkdtempSync(path.join(tmpdir(), "previas-"));
const nomes = Object.keys(cartoes);
for (let i = 0; i < nomes.length; i += 4) {
  await Promise.all(nomes.slice(i, i + 4).map(async (nome) => {
    const base = path.join(tmp, nome);
    writeFileSync(`${base}.html`, cartoes[nome]);
    await rodar(CHROME, ["--headless=new", `--user-data-dir=${base}-perfil`, "--hide-scrollbars", "--allow-file-access-from-files", "--virtual-time-budget=6000", "--window-size=1200,630", `--screenshot=${base}.png`, `file://${base}.html`], { timeout: 40_000 });
    await sharp(`${base}.png`).resize(1200, 630).jpeg({ quality: 82, mozjpeg: true }).toFile(`public/previas/${nome}.jpg`);
  }));
}
rmSync(tmp, { recursive: true, force: true });
