"use client";

import Link from "next/link";
import { useSelectedLayoutSegments } from "next/navigation";
import { Avatar } from "@/components/forum/Avatar";
import { IconeMais } from "@/components/forum/Icones";
import { BotaoLink } from "@/components/ui/Botao";
import { haQuanto } from "@/lib/forum/tempo";
import type { Conversa } from "@/lib/mensagens/tipos";

function Linha({ c, aberta }: { c: Conversa; aberta: boolean }) {
  const nova = c.naoLidas > 0 && !aberta;
  return (
    <li>
      <Link href={`/mensagens/${c.id}`} aria-current={aberta ? "page" : undefined} className="flex items-center gap-4 rounded-xl py-3 transition-colors hover:bg-carvao/50 aria-[current]:bg-sangue/25 md:px-3">
        <Avatar nome={c.outro.nome_exibicao} url={c.outro.avatar_url} tamanho={54} />
        <span className="min-w-0 flex-1">
          <span className={`block truncate font-titulo ${nova || aberta ? "text-ouro" : "text-pergaminho"}`}>{c.outro.nome_exibicao}</span>
          <span className={`block truncate text-[0.95rem] ${nova ? "text-pergaminho" : "text-cinza"}`}>{c.ultimaMinha && "Você: "}{c.ultimoTexto}</span>
        </span>
        <span className="flex shrink-0 flex-col items-end gap-1.5 text-xs text-cinza">
          {c.ultimaEm && <time dateTime={c.ultimaEm} suppressHydrationWarning>{haQuanto(c.ultimaEm)}</time>}
          {nova && <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-ouro px-1.5 text-noite">{c.naoLidas > 99 ? "99+" : c.naoLidas}<span className="sr-only"> não lidas</span></span>}
        </span>
      </Link>
    </li>
  );
}

/** As conversas da pessoa. No celular é a tela de Mensagens; na tela larga fica ao lado da conversa aberta. */
export function ListaMensagens({ conversas }: { conversas: Conversa[] }) {
  const [aberta] = useSelectedLayoutSegments();
  const pedidos = conversas.filter((c) => c.estado === "pendente" && !c.comecei);
  const abertas = conversas.filter((c) => !pedidos.includes(c));
  return (
    // Com uma conversa aberta, a lista só cabe ao lado dela na tela larga.
    <div className={`mensagens-lista mx-auto w-full max-w-[34rem] ${aberta ? "hidden lg:block" : ""}`}>
      <header className="mb-5 flex items-center justify-between">
        <h1 className="font-titulo text-[1.7rem] text-ouro">Mensagens</h1>
        <Link href="/forum/pessoas" aria-label="Nova mensagem" className="flex h-11 w-11 items-center justify-center rounded-full border border-bronze/40 text-ouro hover:border-ouro"><IconeMais /></Link>
      </header>
      {pedidos.length > 0 && (
        <section className="para-hoje mb-10 px-1">
          <h2 className="font-titulo text-lg text-ouro">Querem conversar com você</h2>
          <ul>{pedidos.map((c) => <Linha key={c.id} c={c} aberta={c.id === aberta} />)}</ul>
        </section>
      )}
      {abertas.length > 0 ? (
        <ul className="divide-y divide-bronze/15">{abertas.map((c) => <Linha key={c.id} c={c} aberta={c.id === aberta} />)}</ul>
      ) : pedidos.length === 0 ? (
        <div className="py-14 text-center">
          <p className="mx-auto mb-6 max-w-[30ch] font-leitura text-xl text-balance text-cinza">Suas conversas com a tribo ficam aqui. Só as duas pessoas leem.</p>
          <BotaoLink href="/forum/pessoas">Encontrar alguém</BotaoLink>
        </div>
      ) : null}
    </div>
  );
}
