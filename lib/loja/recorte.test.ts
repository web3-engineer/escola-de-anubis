import { expect, it } from "vitest";
import { caminhoNoBucket, fotosRemovidas } from "./fotos";
import { analisar, ehRecorte, nomeDaFoto } from "./recorte";

/** Um desenho de letras: "#" é produto, "." é fundo transparente. */
const pixels = (linhas: string[]) => {
  const [l, a] = [linhas[0]!.length, linhas.length];
  const d = new Uint8ClampedArray(l * a * 4);
  linhas.join("").split("").forEach((c, i) => (d[i * 4 + 3] = c === "#" ? 255 : 0));
  return [d, l, a] as const;
};

it("acha o produto dentro do fundo transparente", () => {
  expect(analisar(...pixels([".....", "..#..", "..##.", "..#..", "....."]))).toEqual({ x: 2, y: 1, largura: 2, altura: 3 });
});

it("foto com fundo não é recorte", () => {
  expect(analisar(...pixels(["###", "###", "###"]))).toBeNull();
});

it("cantos arredondados de uma captura de tela não fazem dela um recorte", () => {
  const cheia = Array.from({ length: 20 }, () => "#".repeat(20));
  cheia[0] = `.${"#".repeat(18)}.`;
  expect(analisar(...pixels(cheia))).toBeNull();
});

it("imagem toda transparente não é recorte", () => {
  expect(analisar(...pixels(["...", "..."]))).toBeNull();
});

it("o nome do arquivo diz que é recorte, e o resto da casa continua sabendo apagar a foto", () => {
  const base = "https://x.supabase.co";
  const nome = nomeDaFoto("11111111-1111-4111-8111-111111111111", "image/webp", true);
  const url = `${base}/storage/v1/object/public/loja/vendedores/11111111-1111-4111-8111-111111111111/${nome}`;
  expect(nome).toBe("11111111-1111-4111-8111-111111111111-recorte.webp");
  expect(ehRecorte(url)).toBe(true);
  expect(ehRecorte(`${url}?v=2`)).toBe(true);
  expect(caminhoNoBucket(url, base)).toBe(`vendedores/11111111-1111-4111-8111-111111111111/${nome}`);
  expect(fotosRemovidas([url], [], base)).toHaveLength(1);
});

it("foto comum e foto de fora não são recorte", () => {
  expect(ehRecorte(`https://x/${nomeDaFoto("abc", "image/jpeg", false)}`)).toBe(false);
  expect(ehRecorte("https://down-br.img.susercontent.com/file/abc")).toBe(false);
  expect(ehRecorte(null)).toBe(false);
});
