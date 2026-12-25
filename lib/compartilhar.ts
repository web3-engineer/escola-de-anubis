import { tituloCurto } from "@/lib/biblioteca/capa";

/** O endereço público da Escola: as prévias dos links precisam dele por inteiro. */
export const SITE = "https://escoladeanubis.com.br";

/** O que se manda a alguém: um caminho que abre sem conta, e as palavras que vão junto. */
export type Convite = { caminho: string; titulo: string; texto: string };

export const TERRA: Convite = { caminho: "/terra", titulo: "O coração da Terra", texto: "Escute a música que a Terra está fazendo agora." };
export const BIBLIOTECA: Convite = { caminho: "/livros", titulo: "Biblioteca da Escola de Anúbis", texto: "Livros raros da Tradição, em português. Escolha um e comece a ler." };
export const LIVRO = (t: { obra: string; titulo: string; autor: string }): Convite => ({
  caminho: `/livros/${t.obra}`,
  titulo: tituloCurto(t.titulo),
  texto: `${tituloCurto(t.titulo)}, de ${t.autor}. Comece a ler na Escola de Anúbis.`,
});

/** O cartão que aparece na conversa quando o link é colado. As imagens nascem em scripts/gerar-previas.mjs. */
export function previa({ caminho, titulo, texto }: Convite) {
  const imagem = { url: `/previas/${caminho.split("/").at(-1)}.jpg`, width: 1200, height: 630, alt: titulo };
  return {
    title: titulo,
    description: texto,
    alternates: { canonical: caminho },
    openGraph: { title: titulo, description: texto, url: caminho, siteName: "Escola de Anúbis", locale: "pt_BR", type: "website" as const, images: [imagem] },
    twitter: { card: "summary_large_image" as const, title: titulo, description: texto, images: [imagem.url] },
  };
}
