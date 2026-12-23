import Link from "next/link";
import { Avatar } from "@/components/forum/Avatar";
import { IconeMais } from "@/components/forum/Icones";
import { BotaoLink } from "@/components/ui/Botao";
import { haQuanto } from "@/lib/forum/tempo";
import { minhasConversas } from "@/lib/mensagens/consultas";
import type { Conversa } from "@/lib/mensagens/tipos";
import { exigirMembro } from "@/lib/sessao";

export const metadata = { title: "Mensagens" };

function Linha({ c }: { c: Conversa }) {
  const nova = c.naoLidas > 0;
  return (
    <li>
      <Link href={`/mensagens/${c.id}`} className="flex items-center gap-4 rounded-xl py-3 transition-colors hover:bg-carvao/50 md:px-3">
        <Avatar nome={c.outro.nome_exibicao} url={c.outro.avatar_url} tamanho={54} />
        <span className="min-w-0 flex-1">
          <span className={`block truncate font-titulo ${nova ? "text-ouro" : "text-pergaminho"}`}>{c.outro.nome_exibicao}</span>
          <span className={`block truncate text-[0.95rem] ${nova ? "text-pergaminho" : "text-cinza"}`}>{c.ultimaMinha && "Você: "}{c.ultimoTexto}</span>
        </span>
        <span className="flex shrink-0 flex-col items-end gap-1.5 text-xs text-cinza">
          {c.ultimaEm && <time dateTime={c.ultimaEm}>{haQuanto(c.ultimaEm)}</time>}
          {nova && <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-ouro px-1.5 text-noite">{c.naoLidas > 99 ? "99+" : c.naoLidas}<span className="sr-only"> não lidas</span></span>}
        </span>
      </Link>
    </li>
  );
}

export default async function Mensagens() {
  const s = await exigirMembro();
  const conversas = await minhasConversas(s);
  const pedidos = conversas.filter((c) => c.estado === "pendente" && !c.comecei);
  const abertas = conversas.filter((c) => !pedidos.includes(c));
  return (
    <div className="mx-auto max-w-[34rem]">
      <header className="mb-5 flex items-center justify-between">
        <h1 className="font-titulo text-[1.7rem] text-ouro">Mensagens</h1>
        <Link href="/forum/pessoas" aria-label="Nova mensagem" className="flex h-11 w-11 items-center justify-center rounded-full border border-bronze/40 text-ouro hover:border-ouro"><IconeMais /></Link>
      </header>
      {pedidos.length > 0 && (
        <section className="para-hoje mb-10 px-1">
          <h2 className="font-titulo text-lg text-ouro">Querem conversar com você</h2>
          <ul>{pedidos.map((c) => <Linha key={c.id} c={c} />)}</ul>
        </section>
      )}
      {abertas.length > 0 ? (
        <ul className="divide-y divide-bronze/15">{abertas.map((c) => <Linha key={c.id} c={c} />)}</ul>
      ) : pedidos.length === 0 ? (
        <div className="py-14 text-center">
          <p className="mx-auto mb-6 max-w-[30ch] font-leitura text-xl text-balance text-cinza">Suas conversas com a tribo ficam aqui. Só as duas pessoas leem.</p>
          <BotaoLink href="/forum/pessoas">Encontrar alguém</BotaoLink>
        </div>
      ) : null}
    </div>
  );
}
