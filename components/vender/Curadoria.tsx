"use client";

import { useRouter } from "next/navigation";
import { useCallback, useEffect, useLayoutEffect, useRef, useState, useTransition, type ReactNode } from "react";
import { IconeEnviar } from "@/components/forum/Icones";
import { comLinks, MAX_MENSAGEM, porDia } from "@/lib/mensagens/tipos";
import { chamarServidor } from "@/lib/ritual/chamar";
import { criarClienteNavegador } from "@/lib/supabase/navegador";
import { escreverNaCuradoria } from "@/lib/vender/acoes";
import { comoMensagem, type MensagemCuradoria } from "@/lib/vender/tipos";

const FUSO = "America/Sao_Paulo";
const DE_NOVO_MS = 6000;
const hora = (iso: string) => new Intl.DateTimeFormat("pt-BR", { hour: "2-digit", minute: "2-digit", timeZone: FUSO }).format(new Date(iso));

/** A conversa entre quem quer vender e a Escola. `escola`: quem olha é um ADM. `encerrada`: ninguém escreve mais. */
export function Curadoria({ vendedor, iniciais, escola, encerrada, topo, className }: { vendedor: string; iniciais: MensagemCuradoria[]; escola: boolean; encerrada?: ReactNode; topo?: ReactNode; className: string }) {
  const router = useRouter();
  const [vivas, setVivas] = useState<MensagemCuradoria[] | null>(null);
  const [texto, setTexto] = useState("");
  const [erro, setErro] = useState<string>();
  const [enviando, iniciar] = useTransition();
  const rolo = useRef<HTMLDivElement>(null);
  const noFim = useRef(true);
  const mensagens = vivas && vivas.length >= iniciais.length ? vivas : iniciais;
  const quantas = useRef(iniciais.length);

  const buscar = useCallback(async () => {
    if (document.visibilityState !== "visible") return;
    const { data, error } = await criarClienteNavegador().rpc("curadoria_mensagens", { p_vendedor: vendedor });
    const l = (data ?? []) as MensagemCuradoria[];
    if (error || l.length <= quantas.current) return;
    quantas.current = l.length;
    setVivas(l);
    // Também atualiza a decisão no alto da tela e apaga o aviso desta conversa.
    router.refresh();
  }, [vendedor, router]);
  useEffect(() => {
    const t = setInterval(() => void buscar(), DE_NOVO_MS);
    const voltar = () => void buscar();
    document.addEventListener("visibilitychange", voltar);
    return () => { clearInterval(t); document.removeEventListener("visibilitychange", voltar); };
  }, [buscar]);
  useLayoutEffect(() => { const r = rolo.current; if (r && noFim.current) r.scrollTop = r.scrollHeight; }, [mensagens.length]);

  function enviar() {
    const t = texto.trim();
    if (!t || enviando) return;
    setErro(undefined);
    noFim.current = true;
    iniciar(async () => {
      const r = await chamarServidor(() => escreverNaCuradoria(vendedor, t));
      if (!r.ok || r.valor.erro) return setErro(r.ok ? r.valor.erro : r.erro);
      setTexto("");
      await buscar();
    });
  }

  return (
    <section aria-label="Conversa com a curadoria" className={className}>
      {topo}
      <div ref={rolo} role="log" aria-label="Mensagens" tabIndex={0} onScroll={(e) => { const r = e.currentTarget; noFim.current = r.scrollHeight - r.scrollTop - r.clientHeight < 80; }} className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 py-4">
        {porDia(mensagens.map(comoMensagem), new Date(), FUSO).map((g) => (
          <div key={g.dia}>
            <p suppressHydrationWarning className="py-3 text-center text-xs text-cinza">{g.rotulo}</p>
            <ol>
              {(g.mensagens as ReturnType<typeof comoMensagem>[]).map((m, i, l) => {
                const minha = m.da_escola === escola;
                const junto = l[i + 1]?.da_escola === m.da_escola;
                return (
                  <li key={m.id} className={`flex flex-col ${minha ? "items-end" : "items-start"} ${junto ? "mb-1" : "mb-3"}`}>
                    <div className="balao" data-minha={minha} data-ponta={!junto}>
                      {comLinks(m.texto).map((p, k) => (p.href ? <a key={k} href={p.href} target="_blank" rel="noopener noreferrer nofollow" className="underline underline-offset-2">{p.texto}</a> : p.texto))}
                    </div>
                    {!junto && <p className="px-1 pt-1 text-xs text-cinza">{m.da_escola ? (escola && m.autor) || "Escola de Anúbis" : ""}{m.da_escola ? ", " : ""}<time dateTime={m.criada_em}>{hora(m.criada_em)}</time></p>}
                  </li>
                );
              })}
            </ol>
          </div>
        ))}
      </div>
      <footer className="border-t border-bronze/25 px-3 py-2.5">
        {erro && <p role="alert" className="mb-2 px-1 text-sm text-[#e9a297]">{erro}</p>}
        {encerrada ?? (
          <form onSubmit={(e) => { e.preventDefault(); enviar(); }} className="flex items-end gap-2">
            <label htmlFor="recado" className="sr-only">Mensagem</label>
            <textarea
              id="recado"
              rows={1}
              value={texto}
              maxLength={MAX_MENSAGEM}
              onChange={(e) => setTexto(e.target.value)}
              onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing && matchMedia("(pointer: fine)").matches) { e.preventDefault(); enviar(); } }}
              placeholder={escola ? "Responder pela Escola…" : "Mensagem…"}
              className="campo-cresce min-w-0 flex-1 rounded-3xl border border-bronze/45 bg-transparent px-4 py-2.5 text-base text-pergaminho placeholder:text-cinza focus:border-ouro focus:outline-none"
            />
            <button type="submit" aria-label="Enviar" disabled={!texto.trim() || enviando} className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-ouro text-noite transition-opacity disabled:opacity-35 [&_svg]:h-5 [&_svg]:w-5"><IconeEnviar /></button>
          </form>
        )}
      </footer>
    </section>
  );
}
