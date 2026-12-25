import { ConviteAoRito } from "@/components/aberta/ConviteAoRito";
import { Estante } from "@/components/biblioteca/Estante";
import { Compartilhar } from "@/components/ui/Compartilhar";
import { TopoPagina } from "@/components/ui/TopoPagina";
import { listarObras } from "@/lib/biblioteca/carregar";
import { porEstante } from "@/lib/biblioteca/estantes";
import { BIBLIOTECA, previa } from "@/lib/compartilhar";
import { levarParaDentro } from "@/lib/sessao";

export const metadata = previa(BIBLIOTECA);

/** A Biblioteca para quem recebeu o link: as estantes da Escola, e o começo de cada livro. */
export default async function LivrosAbertos() {
  await levarParaDentro("/biblioteca");
  return (
    <>
      <TopoPagina
        titulo="Biblioteca"
        subtitulo="Livros raros da Tradição, traduzidos pela Escola."
        imagem={{ src: "/arte/paginas/biblioteca.webp", alt: "Biblioteca de pedra com estantes e um livro aberto sob o ankh", largura: 680, altura: 336 }}
      />
      <p className="mx-auto max-w-[42ch] text-center font-leitura text-[1.3rem] leading-snug text-balance text-pergaminho/95">Escolha um livro e comece a ler agora. Não precisa de conta.</p>
      <Compartilhar {...BIBLIOTECA} className="mt-5 flex flex-col items-center" />
      <div className="mt-12 space-y-12">
        {porEstante(listarObras()).map((e) => <Estante key={e.slug} nome={e.nome} livros={e.livros} raiz="/livros" />)}
      </div>
      <ConviteAoRito titulo="Os livros inteiros ficam do lado de dentro">Quem faz o rito lê até a última página, escuta com as vozes da Escola, anota no caderno e coloca os próprios livros na estante.</ConviteAoRito>
    </>
  );
}
