import Link from "next/link";
import { Feed } from "@/components/forum/Feed";
import { BotaoLink } from "@/components/ui/Botao";
import { carregarFeed } from "@/lib/forum/consultas";
import { exigirMembro } from "@/lib/sessao";

export const metadata = { title: "Fórum dos Despertos" };

export default async function Forum({ searchParams }: { searchParams: Promise<{ aba?: string }> }) {
  const s = await exigirMembro();
  const aba = (await searchParams).aba === "seguindo" ? "seguindo" : "todos";
  const posts = await carregarFeed(s, { espaco: "forum", aba });
  const abaCls = (a: string) => `border-b-2 px-1 pb-2 font-titulo text-sm tracking-[0.12em] ${aba === a ? "border-ouro text-ouro" : "border-transparent text-cinza hover:text-pergaminho"}`;
  return (
    <div>
      <header className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-titulo text-[2rem] tracking-[0.04em] text-ouro">Fórum dos Despertos</h1>
          <p className="mt-1 font-leitura text-lg text-pergaminho/95 italic">Em ordem de chegada. Sem algoritmo, sem placar.</p>
        </div>
        <BotaoLink href="/forum/novo">Escrever relato</BotaoLink>
      </header>
      <nav className="mb-6 flex gap-6 border-b border-bronze/25" aria-label="Abas do fórum">
        <Link href="/forum" className={abaCls("todos")} aria-current={aba === "todos" ? "page" : undefined}>TODOS</Link>
        <Link href="/forum?aba=seguindo" className={abaCls("seguindo")} aria-current={aba === "seguindo" ? "page" : undefined}>SEGUINDO</Link>
      </nav>
      <Feed posts={posts} espaco="forum" vazio={aba === "seguindo" ? "Você ainda não segue ninguém. Toque no nome de quem escreveu para seguir." : "Ninguém escreveu ainda. O primeiro relato pode ser o seu."} />
    </div>
  );
}
