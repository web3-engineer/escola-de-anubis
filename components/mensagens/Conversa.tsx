"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useLayoutEffect, useRef, useState, useTransition } from "react";
import { Avatar } from "@/components/forum/Avatar";
import { Denunciar } from "@/components/forum/Denunciar";
import { IconeEnviar, IconeVoltar } from "@/components/forum/Icones";
import { bloquear } from "@/lib/forum/acoes";
import { enviarMensagem, mensagensAnteriores, responderPedido } from "@/lib/mensagens/acoes";
import { comLinks, LEVA_MENSAGENS, MAX_MENSAGEM, porDia, type Conversa as Dados, type Mensagem } from "@/lib/mensagens/tipos";
import { chamarServidor } from "@/lib/ritual/chamar";
import { criarClienteNavegador } from "@/lib/supabase/navegador";
import { useConversa } from "./useConversa";

const FUSO = "America/Sao_Paulo";
const hora = (iso: string) => new Intl.DateTimeFormat("pt-BR", { hour: "2-digit", minute: "2-digit", timeZone: FUSO }).format(new Date(iso));

function Texto({ children }: { children: string }) {
  return comLinks(children).map((p, i) => (p.href ? <a key={i} href={p.href} target="_blank" rel="noopener noreferrer nofollow" className="underline underline-offset-2">{p.texto}</a> : p.texto));
}

/** Uma conversa de duas pessoas. */
export function Conversa({ conversa, iniciais, eu }: { conversa: Dados; iniciais: Mensagem[]; eu: string }) {
  const router = useRouter();
  const { mensagens, vista, digitando, acrescentar, tirar, aceitou, avisarDigitando } = useConversa(conversa.id, eu, iniciais, conversa.vista);
  const [texto, setTexto] = useState("");
  const [erro, setErro] = useState<string>();
  const [tocada, setTocada] = useState<string>();
  const [temMais, setTemMais] = useState(iniciais.length === LEVA_MENSAGENS);
  const [ocupada, iniciar] = useTransition();
  const rolo = useRef<HTMLDivElement>(null);
  const noFim = useRef(true);
  const alturaAntes = useRef<number | null>(null);
  const campo = useRef<HTMLTextAreaElement>(null);
  const nome = conversa.outro.nome_exibicao;
  const ultima = mensagens.at(-1);
  const minhaUltima = mensagens.findLast((m) => m.autor === eu);

  // Fica no fim quando chega mensagem; ao buscar as antigas, mantém o que a pessoa estava lendo no lugar.
  useLayoutEffect(() => {
    const r = rolo.current;
    if (!r) return;
    if (alturaAntes.current !== null) {
      r.scrollTop += r.scrollHeight - alturaAntes.current;
      alturaAntes.current = null;
    } else if (noFim.current) r.scrollTop = r.scrollHeight;
  }, [mensagens.length, ultima?.id, digitando]);
  // O teclado do celular encolhe a área: o fim continua à vista.
  useEffect(() => {
    const r = rolo.current;
    if (!r || typeof ResizeObserver === "undefined") return;
    const o = new ResizeObserver(() => { if (noFim.current) r.scrollTop = r.scrollHeight; });
    o.observe(r);
    return () => o.disconnect();
  }, []);

  function enviar() {
    const t = texto.trim();
    if (!t || ocupada) return;
    setErro(undefined);
    noFim.current = true;
    iniciar(async () => {
      const r = await chamarServidor(() => enviarMensagem(conversa.outro.id, t));
      if (!r.ok) return setErro(r.erro);
      if ("erro" in r.valor) return setErro(r.valor.erro);
      setTexto("");
      acrescentar([r.valor.mensagem]);
      if (conversa.id === null) router.replace(`/mensagens/${r.valor.mensagem.conversa_id}`);
      else if (conversa.estado !== "aceita") { aceitou(); router.refresh(); }
      campo.current?.focus();
    });
  }
  const anteriores = () => iniciar(async () => {
    if (!conversa.id || !mensagens[0]) return;
    const r = await chamarServidor(() => mensagensAnteriores(conversa.id!, mensagens[0]!.criada_em));
    if (!r.ok) return setErro(r.erro);
    alturaAntes.current = rolo.current?.scrollHeight ?? null;
    acrescentar(r.valor);
    setTemMais(r.valor.length === LEVA_MENSAGENS);
  });
  const responder = (aceitar: boolean) => iniciar(async () => {
    const r = await chamarServidor(() => responderPedido(conversa.id!, aceitar));
    if (!r.ok || !r.valor.ok) return setErro(r.ok ? "Não consegui responder agora." : r.erro);
    if (!aceitar) return router.replace("/mensagens");
    aceitou();
    router.refresh();
  });
  const desfazer = (m: Mensagem) => iniciar(async () => {
    const { data, error } = await criarClienteNavegador().from("mensagens").delete().eq("id", m.id).select("id");
    if (error || !data?.length) return setErro("Não consegui desfazer. Tente de novo.");
    tirar(m.id);
  });

  const pedido = !conversa.comecei && conversa.estado !== "aceita" && conversa.id !== null;
  const esperando = conversa.comecei && conversa.estado !== "aceita" && minhaUltima !== undefined;

  return (
    <section aria-label={`Conversa com ${nome}`} className="conversa">
      <header className="flex items-center gap-3 border-b border-bronze/25 px-3 py-2.5">
        <Link href="/mensagens" aria-label="Voltar às mensagens" className="flex h-11 w-9 items-center justify-center text-pergaminho hover:text-ouro"><IconeVoltar /></Link>
        <Link href={`/membro/${conversa.outro.id}`} className="flex min-w-0 items-center gap-3">
          <Avatar nome={nome} url={conversa.outro.avatar_url} tamanho={38} />
          <span className="min-w-0">
            <span className="block truncate font-titulo text-[1.02rem] leading-tight text-pergaminho">{nome}</span>
            <span aria-live="polite" className="block text-xs text-ouro">{digitando ? "digitando…" : ""}</span>
          </span>
        </Link>
      </header>

      <div ref={rolo} role="log" aria-label="Mensagens" tabIndex={0} onScroll={(e) => { const r = e.currentTarget; noFim.current = r.scrollHeight - r.scrollTop - r.clientHeight < 80; }} className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 py-4">
        {temMais && <button type="button" disabled={ocupada} onClick={anteriores} className="mx-auto mb-4 block py-2 text-sm text-ouro hover:underline">Ver mensagens anteriores</button>}
        {mensagens.length === 0 && (
          <div className="flex h-full flex-col items-center justify-center gap-3 text-center">
            <Avatar nome={nome} url={conversa.outro.avatar_url} tamanho={84} anel />
            <p className="max-w-[26ch] font-leitura text-lg text-balance text-cinza">Escreva para {nome}. O que for dito aqui fica só entre vocês.</p>
          </div>
        )}
        {porDia(mensagens, new Date(), FUSO).map((g) => (
          <div key={g.dia}>
            <p suppressHydrationWarning className="py-3 text-center text-xs text-cinza">{g.rotulo}</p>
            <ol>
              {g.mensagens.map((m, i) => {
                const minha = m.autor === eu;
                const junto = g.mensagens[i + 1]?.autor === m.autor;
                return (
                  <li key={m.id} className={`flex flex-col ${minha ? "items-end" : "items-start"} ${junto ? "mb-1" : "mb-3"}`}>
                    <div className="balao" data-minha={minha} data-ponta={!junto} onClick={(e) => { if (!(e.target as HTMLElement).closest("a")) setTocada(tocada === m.id ? undefined : m.id); }}>
                      <Texto>{m.texto}</Texto>
                    </div>
                    <div className={`flex max-w-[82%] items-start gap-4 px-1 text-xs text-cinza ${tocada === m.id ? "" : "sr-only focus-within:not-sr-only"}`}>
                      <time dateTime={m.criada_em} className="py-1.5">{hora(m.criada_em)}</time>
                      {minha ? <button type="button" disabled={ocupada} onClick={() => desfazer(m)} className="py-1.5 hover:text-brasa">Desfazer envio</button> : <Denunciar alvoTipo="mensagem" alvoId={m.id} />}
                    </div>
                  </li>
                );
              })}
            </ol>
          </div>
        ))}
        {ultima && ultima.autor === eu && vista && Date.parse(vista) >= Date.parse(ultima.criada_em) && <p className="-mt-2 pr-1 text-right text-xs text-cinza">Visto</p>}
        {digitando && <div className="balao balao-digitando" data-minha={false} data-ponta aria-hidden><i /><i /><i /></div>}
      </div>

      <footer className="border-t border-bronze/25 px-3 py-2.5">
        {erro && <p role="alert" className="mb-2 px-1 text-sm text-[#e9a297]">{erro}</p>}
        {conversa.bloqueada ? (
          <p className="py-2 text-center text-sm text-cinza">Não dá para escrever nesta conversa.</p>
        ) : pedido ? (
          <div className="space-y-2.5 py-1 text-center">
            <p className="text-sm text-balance text-cinza">{conversa.estado === "recusada" ? `Você recusou a conversa com ${nome}.` : `${nome} quer conversar com você. A pessoa só vê que você leu se você aceitar.`}</p>
            <div className="flex gap-2.5">
              {conversa.estado === "pendente" && <button type="button" disabled={ocupada} onClick={() => responder(false)} className="h-11 flex-1 rounded-lg border border-bronze/50 font-titulo text-[0.95rem] text-pergaminho hover:border-ouro">Agora não</button>}
              <button type="button" disabled={ocupada} onClick={() => responder(true)} className="h-11 flex-1 rounded-lg bg-ouro font-titulo text-[0.95rem] text-noite hover:brightness-110">Aceitar</button>
            </div>
            <button type="button" disabled={ocupada} onClick={() => { if (confirm(`Bloquear ${nome}?`)) iniciar(async () => { await bloquear(conversa.outro.id, true); router.replace("/mensagens"); }); }} className="py-1 text-xs text-cinza hover:text-brasa">Bloquear</button>
          </div>
        ) : esperando ? (
          <p role="status" className="py-2 text-center text-sm text-balance text-cinza">Seu recado foi. Quando {nome} aceitar, a conversa continua aqui.</p>
        ) : (
          <form onSubmit={(e) => { e.preventDefault(); enviar(); }} className="flex items-end gap-2">
            <label htmlFor="mensagem" className="sr-only">Mensagem para {nome}</label>
            <textarea
              ref={campo}
              id="mensagem"
              rows={1}
              value={texto}
              maxLength={MAX_MENSAGEM}
              onChange={(e) => { setTexto(e.target.value); if (e.target.value.trim()) avisarDigitando(); }}
              onKeyDown={(e) => {
                // No computador, Enter envia e Shift+Enter quebra a linha; no celular, o Enter do teclado quebra a linha.
                if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing && matchMedia("(pointer: fine)").matches) { e.preventDefault(); enviar(); }
              }}
              placeholder="Mensagem…"
              className="campo-cresce min-w-0 flex-1 rounded-3xl border border-bronze/45 bg-transparent px-4 py-2.5 text-base text-pergaminho placeholder:text-cinza focus:border-ouro focus:outline-none"
            />
            <button type="submit" aria-label="Enviar" disabled={!texto.trim() || ocupada} className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-ouro text-noite transition-opacity disabled:opacity-35 [&_svg]:h-5 [&_svg]:w-5"><IconeEnviar /></button>
          </form>
        )}
      </footer>
    </section>
  );
}
