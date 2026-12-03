import { describe, expect, it } from "vitest";
import { caminhoNoBucket, conferirArquivo, fotosRemovidas } from "./fotos";

const base = "https://abc.supabase.co";
const nossa = `${base}/storage/v1/object/public/loja/produtos/7d1f4f7e-1111-4222-8333-444455556666.webp`;
const shopee = "https://down-br.img.susercontent.com/file/x.webp";

describe("fotos da loja", () => {
  it("reconhece só as fotos enviadas pelo painel", () => {
    expect(caminhoNoBucket(nossa, base)).toBe("produtos/7d1f4f7e-1111-4222-8333-444455556666.webp");
    expect(caminhoNoBucket(shopee, base)).toBeNull();
    expect(caminhoNoBucket(`${base}/storage/v1/object/public/loja/../fotos/a.webp`, base)).toBeNull();
    expect(caminhoNoBucket(`${base}/storage/v1/object/public/fotos/produtos/a.webp`, base)).toBeNull();
    expect(caminhoNoBucket(`${base}/storage/v1/object/public/loja/produtos/%E0%A4%A.webp`, base)).toBeNull();
  });

  it("lista para apagar só as fotos do painel que saíram do produto", () => {
    expect(fotosRemovidas([nossa, shopee], [shopee], base)).toEqual(["produtos/7d1f4f7e-1111-4222-8333-444455556666.webp"]);
    expect(fotosRemovidas([nossa, shopee], [nossa], base)).toEqual([]);
  });

  it("recusa foto de outro tipo ou acima de 5 MB antes de enviar", () => {
    expect(conferirArquivo({ type: "image/webp", size: 1000, name: "a.webp" })).toBeNull();
    expect(conferirArquivo({ type: "image/gif", size: 1000, name: "a.gif" })).toBe("a.gif: use foto JPG, WebP ou PNG.");
    expect(conferirArquivo({ type: "image/jpeg", size: 5 * 1024 * 1024 + 1, name: "b.jpg" })).toBe("b.jpg: a foto passa de 5 MB.");
  });
});
