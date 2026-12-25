import { ConviteAoRito } from "@/components/aberta/ConviteAoRito";
import { PaginaDaTerra } from "@/components/ressonancia/PaginaDaTerra";
import { previa, TERRA } from "@/lib/compartilhar";
import { levarParaDentro } from "@/lib/sessao";

export const metadata = previa(TERRA);

/** O coração da Terra para quem recebeu o link: abre e toca sem conta. */
export default async function TerraAberta() {
  await levarParaDentro("/ressonancia");
  return (
    <>
      <PaginaDaTerra livros="/livros" />
      <ConviteAoRito titulo="A Terra toca em toda a Escola">Do lado de dentro, a música acompanha a leitura, as vozes que leem os livros e as conversas com Anúbis.</ConviteAoRito>
    </>
  );
}
