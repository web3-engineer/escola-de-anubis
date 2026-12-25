import { TopoPagina } from "@/components/ui/TopoPagina";
import { lerAgora } from "@/lib/ressonancia/disco";
import { ComoSeMede } from "./ComoSeMede";
import { Leitura } from "./Leitura";
import { NoTempoCerto } from "./NoTempoCerto";
import { OQueE } from "./OQueE";

/** O coração da Terra: a mesma página para quem é da Escola e para quem recebeu o link. Primeiro a explicação; no fim, as músicas. */
export async function PaginaDaTerra({ livros }: { livros: string }) {
  return (
    <div className="space-y-14">
      <TopoPagina titulo="O coração da Terra" subtitulo="A ressonância de Schumann, ouvida e feita música." />
      <Leitura inicial={await lerAgora()} livros={livros}>
        <section aria-labelledby="ressonancia">
          <h2 id="ressonancia" className="font-titulo text-[1.5rem] text-ouro">O que é ressonância</h2>
          <p className="mt-3 font-leitura text-[1.25rem] leading-snug text-pergaminho/95">
            Empurre um balanço no tempo certo, e cada empurrão pequeno o leva mais alto. Empurre fora do tempo, e ele para. Tudo o que vibra tem o seu tempo: a corda do violão, a taça, o sino. Quando o toque bate com ele, o som cresce. Isso é ressonância, e a Terra também tem a dela.
          </p>
          <NoTempoCerto />
        </section>
        <OQueE />
        <ComoSeMede />
      </Leitura>
    </div>
  );
}
