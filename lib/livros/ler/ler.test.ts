// @vitest-environment jsdom
import { strToU8, zipSync } from "fflate";
import { describe, expect, it } from "vitest";
import { lerArquivo, tituloDoNome } from ".";
import { capitulosDe, linhasDaPagina, paragrafosDe, semRepetidos, type LinhaPdf } from "./pdf";

const arquivo = (name: string, b: Uint8Array) => ({ name, size: b.length, arrayBuffer: async () => b.slice().buffer as ArrayBuffer });
const zip = (f: Record<string, string>) => zipSync(Object.fromEntries(Object.entries(f).map(([k, v]) => [k, strToU8(v)])));
const html = (corpo: string) => `<?xml version="1.0"?><html xmlns="http://www.w3.org/1999/xhtml" xmlns:epub="http://www.idpf.org/2007/ops"><head><title>x</title></head><body>${corpo}</body></html>`;
const epub = (extra: Record<string, string> = {}) => zip({
  "META-INF/container.xml": `<container xmlns="urn:oasis:names:tc:opendocument:xmlns:container"><rootfiles><rootfile full-path="OEBPS/livro.opf"/></rootfiles></container>`,
  "OEBPS/livro.opf": `<package xmlns="http://www.idpf.org/2007/opf" xmlns:dc="http://purl.org/dc/elements/1.1/"><metadata><dc:title>O Livro</dc:title><dc:creator>Alguém</dc:creator><dc:language>pt-BR</dc:language></metadata>
    <manifest><item id="n" href="nav.xhtml" properties="nav" media-type="application/xhtml+xml"/><item id="a" href="t/um%20a.xhtml" media-type="application/xhtml+xml"/><item id="b" href="t/dois.xhtml" media-type="application/xhtml+xml"/></manifest>
    <spine><itemref idref="n"/><itemref idref="a"/><itemref idref="b"/></spine></package>`,
  "OEBPS/nav.xhtml": html(`<nav epub:type="toc"><ol><li><a href="t/um%20a.xhtml#c1">Capítulo I</a></li><li><a href="t/um%20a.xhtml#c2">O segundo</a></li><li><a href="t/dois.xhtml">O terceiro</a></li></ol></nav>`),
  "OEBPS/t/um a.xhtml": html(`<div id="pg-header">aviso</div><h2 id="c1">Capítulo I</h2><h3>A porta</h3><p>Era <i>uma</i> vez<a epub:type="noteref">1</a>.</p><p>Verso um<br/>verso dois</p><span class="pagenum">12</span><div id="c2"><p>Outro começo.</p></div>`),
  "OEBPS/t/dois.xhtml": html(`<p>Fim &amp; recomeço.</p>`),
  ...extra,
});

describe("EPUB", () => {
  it("segue o sumário do livro, junta o título partido e deixa de fora o que não é texto", async () => {
    expect(await lerArquivo(arquivo("x.epub", epub()))).toEqual({
      titulo: "O Livro", autor: "Alguém", idioma: "pt",
      capitulos: [
        { titulo: "Capítulo I · A porta", paragrafos: ["Era uma vez.", "Verso um\nverso dois"] },
        { titulo: "O segundo", paragrafos: ["Outro começo."] },
        { titulo: "O terceiro", paragrafos: ["Fim & recomeço."] },
      ],
    });
  });
  it("livro protegido e arquivo quebrado dizem o porquê", async () => {
    const preso = epub({ "META-INF/encryption.xml": `<encryption xmlns:enc="http://www.w3.org/2001/04/xmlenc#"><enc:CipherReference URI="OEBPS/t/dois.xhtml"/></encryption>` });
    await expect(lerArquivo(arquivo("x.epub", preso))).rejects.toThrow("proteção");
    await expect(lerArquivo(arquivo("x.epub", strToU8("PK quebrado")))).rejects.toThrow("danificado");
    await expect(lerArquivo(arquivo("x.epub", zip({ "a.xml": "<a/>" })))).rejects.toThrow("EPUB válido");
  });
});

it("Word: os títulos abrem capítulos", async () => {
  const p = (t: string, estilo = "") => `<w:p>${estilo && `<w:pPr><w:pStyle w:val="${estilo}"/></w:pPr>`}<w:r><w:t>${t}</w:t></w:r></w:p>`;
  const b = zip({ "word/document.xml": `<w:document xmlns:w="w"><w:body>${p("Um", "Heading1")}${p("Texto um.")}${p("Dois", "Ttulo1")}${p("Texto dois.")}</w:body></w:document>` });
  const l = await lerArquivo(arquivo("Meu_diário.docx", b));
  expect(l.titulo).toBe("Meu diário");
  expect(l.capitulos).toEqual([{ titulo: "Um", paragrafos: ["Texto um."] }, { titulo: "Dois", paragrafos: ["Texto dois."] }]);
});

describe("texto simples", () => {
  it("abre capítulos nos títulos, junta linhas quebradas e mantém os versos", async () => {
    const longa = "Esta linha foi quebrada no meio só para caber na largura da página";
    const l = await lerArquivo(arquivo("a.txt", strToU8(`CAPÍTULO I\n\n${longa}\n${longa}.\n\nO céu\nabriu\n\nCapítulo 2 - A volta\n\nFim.`)));
    expect(l.capitulos).toEqual([{ titulo: "CAPÍTULO I", paragrafos: [`${longa} ${longa}.`, "O céu\nabriu"] }, { titulo: "Capítulo 2 - A volta", paragrafos: ["Fim."] }]);
  });
  it("entende arquivo antigo do Windows", async () => {
    expect((await lerArquivo(arquivo("a.txt", new Uint8Array([0xc9, 0x20, 0x61, 0xe7, 0xe3, 0x6f])))).capitulos[0]!.paragrafos).toEqual(["É ação"]);
  });
  it("vazio, Kindle e formato antigo são recusados com o caminho a seguir", async () => {
    await expect(lerArquivo(arquivo("a.txt", new Uint8Array()))).rejects.toThrow("vazio");
    await expect(lerArquivo(arquivo("a.txt", strToU8("  \n ")))).rejects.toThrow("Não achei texto");
    await expect(lerArquivo(arquivo("a.mobi", strToU8("xxBOOKMOBIxx")))).rejects.toThrow("Kindle");
    await expect(lerArquivo(arquivo("a.doc", new Uint8Array([0xd0, 0xcf, 0, 0, 0, 0])))).rejects.toThrow("formato");
  });
});

describe("PDF", () => {
  const l = (texto: string, y: number, o: Partial<LinhaPdf> = {}): LinhaPdf => ({ texto, x: 50, fim: 500, y, corpo: 12, ...o });
  it("junta pedaços da mesma linha com os espaços certos", () => {
    const p = (texto: string, x: number, y: number, largura: number) => ({ texto, x, y, largura, corpo: 12 });
    expect(linhasDaPagina([p("Os lá", 50, 700, 30), p("bios", 80, 700, 20), p("da", 106, 700.4, 10), p("sabedoria", 50, 685, 60)]).map((x) => x.texto)).toEqual(["Os lábios da", "sabedoria"]);
  });
  it("tira cabeçalho e número de página, refaz a palavra partida e separa os parágrafos", () => {
    const pagina = (n: number, meio: LinhaPdf[]) => [l("O LIVRO DOS MORTOS", 800), ...meio, l(String(n), 20, { fim: 60 })];
    const paginas = [
      pagina(1, [l("Primeira linha que segue até a mar-", 700), l("gem direita e acaba aqui.", 685, { fim: 300 }), l("Segundo parágrafo continua", 670, { x: 70 })]),
      pagina(2, [l("na outra página até o fim.", 700, { fim: 280 }), l("Terceiro.", 685, { x: 70, fim: 120 })]),
      pagina(3, [l("Quarto.", 700, { x: 70, fim: 110 })]),
    ];
    expect(paragrafosDe(semRepetidos(paginas)).map((p) => p.texto)).toEqual(["Primeira linha que segue até a margem direita e acaba aqui.", "Segundo parágrafo continua na outra página até o fim.", "Terceiro.", "Quarto."]);
  });
  it("capítulos: marcadores, depois títulos, depois páginas", () => {
    const p = (texto: string, pagina: number, titulo = false) => ({ texto, pagina, titulo });
    expect(capitulosDe([p("a", 0), p("b", 3)], [{ titulo: "Um", pagina: 0 }, { titulo: "Dois", pagina: 2 }]).map((c) => c.titulo)).toEqual(["Um", "Dois"]);
    expect(capitulosDe([p("CAPÍTULO I", 0, true), p("a", 0), p("CAPÍTULO II", 1, true), p("b", 1)], [])).toEqual([{ titulo: "CAPÍTULO I", paragrafos: ["a"] }, { titulo: "CAPÍTULO II", paragrafos: ["b"] }]);
    expect(capitulosDe([p("a", 0), p("b", 25)], []).map((c) => c.titulo)).toEqual(["A partir da página 1", "A partir da página 21"]);
  });
});

it("o nome do arquivo vira título", () => {
  expect(tituloDoNome("O_Livro-dos.Mortos (1).pdf")).toBe("O Livro dos Mortos");
  expect(tituloDoNome("Corpus Hermeticum - Tratado I.epub")).toBe("Corpus Hermeticum - Tratado I");
});
