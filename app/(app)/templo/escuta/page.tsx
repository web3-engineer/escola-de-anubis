import Link from "next/link";
import { Compartilhar } from "@/components/ui/Compartilhar";
import { Escuta } from "@/components/escuta/Escuta";
import { exigirMembro } from "@/lib/sessao";

export const metadata = { title: "Escuta dos cristais" };

export default async function PaginaEscuta() {
  await exigirMembro();
  return <div className="tela-larga mx-auto max-w-3xl space-y-8">
    <Link href="/templo" className="inline-flex min-h-11 items-center text-ouro hover:underline">← Voltar ao Templo</Link>
    <header className="space-y-3">
      <p className="font-titulo text-sm tracking-[.18em] text-bronze uppercase">Uma experiência de escuta</p>
      <h1 className="font-titulo text-3xl text-ouro sm:text-4xl">Escuta dos cristais</h1>
      <p className="font-leitura text-xl leading-snug text-pergaminho/90">Ouça um pequeno toque virar um tom. Aproxime uma pedra do celular e descubra o som desse encontro.</p>
    </header>
    <Escuta />
    <Compartilhar caminho="/templo/escuta" titulo="Escuta dos cristais" texto="Conheça a escuta dos cristais na Escola de Anúbis." rotulo="Compartilhar esta experiência" />
    <section className="space-y-2 font-leitura text-lg leading-snug text-cinza">
      <h2 className="font-titulo text-xl text-ouro">O que estamos ouvindo?</h2>
      <p>Quando você toca suavemente uma pedra, ela e a superfície ao redor vibram e produzem um som. O microfone escuta esse encontro por alguns segundos. A partir de uma das frequências mais fortes captadas, a Escola cria um som ambiente para acompanhar a sua experiência.</p>
      <p>Cada escuta nasce do seu toque, da pedra e do espaço ao seu redor. Experimente em silêncio e perceba como o som muda. O resultado é momentâneo e fica somente no seu aparelho.</p>
      <p>O microfone também capta sons do ambiente: a leitura não identifica o cristal nem isola uma frequência própria do mineral. Esta é uma experiência criativa de escuta.</p>
    </section>
  </div>;
}
