import Link from "next/link";
import { Logo } from "@/components/marca/Logo";
import { LinkComecar } from "@/components/portal/LinkComecar";
import { BotaoDaTerra, CuidarDaTerra } from "@/components/ressonancia/TocadorDaTerra";

/** O que se abre por um link recebido, sem conta: a Terra, a Biblioteca e o começo dos livros. */
export default function LayoutAberto({ children }: LayoutProps<"/">) {
  return (
    <div className="landing aberta relative z-10">
      <div aria-hidden className="landing-ceu"><i /><i /><i /></div>
      <CuidarDaTerra />
      <header className="fixed inset-x-3 top-[calc(.75rem+env(safe-area-inset-top))] z-40">
        <div className="cristal landing-barra mx-auto flex h-14 max-w-6xl items-center gap-2 pr-2 pl-14 md:gap-6 md:pr-16 md:pl-6">
          <Link href="/" aria-label="Escola de Anúbis" className="flex min-w-0 items-center gap-3">
            <Logo pequena prioridade className="h-9 w-auto" />
            <span className="hidden truncate font-titulo text-[0.98rem] text-pergaminho min-[480px]:block">Escola de Anúbis</span>
          </Link>
          <nav aria-label="Aberto a todos" className="mx-auto hidden gap-7 text-[1rem] md:flex">
            <Link href="/livros" className="py-2 text-pergaminho/85 hover:text-ouro">Biblioteca</Link>
            <Link href="/terra" className="py-2 text-pergaminho/85 hover:text-ouro">O coração da Terra</Link>
          </nav>
          <div className="ml-auto flex items-center gap-1 md:ml-0 md:gap-3">
            <BotaoDaTerra className="h-11 w-11" />
            <Link href="/rito/entrar" className="px-2 py-2 text-[1rem] text-pergaminho/90 hover:text-ouro">Entrar</Link>
            <LinkComecar className="landing-botao rounded-full px-4 py-2 font-titulo text-[0.92rem] tracking-[0.04em] whitespace-nowrap">Fazer o rito</LinkComecar>
          </div>
        </div>
      </header>
      <main className="mx-auto w-full max-w-3xl px-5 pt-[calc(6.5rem+env(safe-area-inset-top))] pb-14 md:px-10 md:pt-28">{children}</main>
      <footer className="mx-auto flex max-w-3xl flex-wrap justify-center gap-x-8 gap-y-1 border-t border-bronze/25 px-5 pt-6 pb-[calc(2.5rem+env(safe-area-inset-bottom))] text-[1rem]">
        <Link href="/livros" className="py-2 text-pergaminho/90 hover:text-ouro">Biblioteca</Link>
        <Link href="/terra" className="py-2 text-pergaminho/90 hover:text-ouro">O coração da Terra</Link>
        <Link href="/" className="py-2 text-pergaminho/90 hover:text-ouro">Conhecer a Escola</Link>
      </footer>
    </div>
  );
}
