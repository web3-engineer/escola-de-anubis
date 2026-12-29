import Link from "next/link";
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
    <section className="space-y-2 font-leitura text-lg leading-snug text-cinza">
      <h2 className="font-titulo text-xl text-ouro">O que estamos ouvindo?</h2>
      <p>O microfone capta sons do ambiente. O aplicativo escolhe uma frequência forte da gravação e cria um tom a partir dela. O toque, a superfície e os ruídos ao redor influenciam o resultado.</p>
      <p>O celular não identifica cristais nem mede uma frequência própria do mineral. Esta é uma experiência criativa de escuta, não uma análise da pedra.</p>
    </section>
  </div>;
}
