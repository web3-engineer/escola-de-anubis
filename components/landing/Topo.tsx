import Link from "next/link";
import { Logo } from "@/components/marca/Logo";
import { LinkComecar } from "@/components/portal/LinkComecar";
import { PAGINA_INICIAL, type Volta } from "@/lib/paginaInicial";

const ANCORAS = [
  { href: "#caminho", nome: "O caminho" },
  { href: "#escola", nome: "A Escola" },
  { href: "#igreja", nome: "A Igreja" },
  { href: "#duvidas", nome: "Dúvidas" },
];

/** Barra fixa da página de entrada. No celular leva só a marca: as portas ficam no cartão de abertura. O botão do tema flutua por cima dela (ver .landing em globals.css). */
export function Topo({ voltar }: { voltar?: Volta }) {
  return (
    <header className="fixed inset-x-3 top-[calc(.75rem+env(safe-area-inset-top))] z-40">
      <div data-lente="" className="cristal landing-barra mx-auto flex h-14 max-w-6xl items-center gap-6 px-14 max-md:justify-center md:pr-16 md:pl-6">
        <Link href={voltar ? PAGINA_INICIAL : "/"} aria-label="Escola de Anúbis" className="flex items-center gap-3">
          <Logo pequena prioridade className="h-9 w-auto" />
          <span className="font-titulo text-[0.98rem] whitespace-nowrap text-pergaminho">Escola de Anúbis</span>
        </Link>
        <nav aria-label="Nesta página" className="mx-auto hidden gap-7 text-[1rem] lg:flex">
          {ANCORAS.map((a) => <a key={a.href} href={a.href} className="text-pergaminho/85 hover:text-ouro">{a.nome}</a>)}
        </nav>
        <div className="ml-auto hidden items-center gap-4 md:flex lg:ml-0">
          {voltar ? <Link href={voltar.href} className="landing-botao rounded-full px-5 py-2 font-titulo text-[0.92rem] tracking-[0.06em] whitespace-nowrap">{voltar.nome}</Link> : (
            <>
              <Link href="/rito/entrar" className="py-2 text-[1rem] text-pergaminho/90 hover:text-ouro">Entrar</Link>
              <LinkComecar className="landing-botao rounded-full px-5 py-2 font-titulo text-[0.92rem] tracking-[0.06em] whitespace-nowrap">Começar</LinkComecar>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
