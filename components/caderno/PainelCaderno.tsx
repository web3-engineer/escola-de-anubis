"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { DateTime } from "luxon";
import { useCallback, useEffect, useRef, useState } from "react";
import { lerProgresso } from "@/lib/biblioteca/preferencias";
import { arrancarPagina, listarPaginas, salvarPagina } from "@/lib/caderno/acoes";
import { apagarRascunho, guardarRascunho, lerRascunhos } from "@/lib/caderno/rascunho";
import { criarSalvador } from "@/lib/caderno/salvador";
import { LIMITE_PAGINA, type ContextoPagina, type PaginaCaderno } from "@/lib/caderno/tipos";
import { chamarServidor } from "@/lib/ritual/chamar";

/** A página aberta. `salva` = já existe no banco. Página nova guarda onde nasceu (caminho e âncora). */
type Atual = { id: string; texto: string; contexto: ContextoPagina | null; criado_em: string | null; atualizado_em: string | null; caminho: string | null; ancora: string | null; salva: boolean };
type Status = "" | "salvando" | "salvo" | "offline" | "erro";

const CAPITULO = /^\/biblioteca\/textos\/([a-z0-9-]+)\/(\d+)$/;
const EPOCA = new Date(0).toISOString();

/** Âncora de onde o membro está: a do endereço ou, lendo um capítulo, o parágrafo visível que o leitor guardou. */
function ancoraAtual(caminho: string): string | null {
  const hash = decodeURIComponent(window.location.hash.slice(1));
  if (hash) return hash;
  const m = CAPITULO.exec(caminho);
  if (!m) return null;
  const p = lerProgresso(m[1]!);
  return p && p.cap === Number(m[2]) ? p.ancora : null;
}

const naBiblioteca = (c: string) => /^\/biblioteca\/(v|textos)\/./.test(c);
const deServidor = (p: PaginaCaderno): Atual => ({ ...p, caminho: null, ancora: null, salva: true });

function quando(iso: string | null): string {
  const d = iso ? DateTime.fromISO(iso) : DateTime.now();
  return d.setLocale("pt-BR").toFormat("d 'de' LLLL 'de' yyyy · HH'h'mm");
}

type Props = { alvo: { id: string | null; pedido: number }; aoFechar: () => void; registrar: (fechar: (() => Promise<void>) | null) => void };

export function PainelCaderno({ alvo, aoFechar, registrar }: Props) {
  const caminho = usePathname();
  const router = useRouter();
  const [paginas, setPaginas] = useState<PaginaCaderno[]>([]);
  const [atual, setAtual] = useState<Atual | null>(null);
  const [status, setStatus] = useState<Status>("");
  const [altura, setAltura] = useState<number | null>(null);
  const atualRef = useRef<Atual | null>(null);
  const salvador = useRef<ReturnType<typeof criarSalvador> | null>(null);
  const texto = useRef<HTMLTextAreaElement>(null);
  useEffect(() => {
    atualRef.current = atual;
  }, [atual]);

  const novaEmBranco = useCallback((): Atual => {
    const c = window.location.pathname;
    return { id: crypto.randomUUID(), texto: "", contexto: null, criado_em: null, atualizado_em: null, caminho: c, ancora: ancoraAtual(c), salva: false };
  }, []);

  /** Aplica no estado o que o servidor devolveu (página gravada, removida ou cópia nova). */
  const aplicar = useCallback((id: string, pagina: PaginaCaderno | null, copia?: PaginaCaderno) => {
    setPaginas((ps) => {
      let n = ps.filter((p) => p.id !== id);
      if (pagina) n = [...n, pagina];
      if (copia) n = [...n, copia];
      return n.sort((a, b) => a.criado_em.localeCompare(b.criado_em));
    });
    setAtual((a) => (a && a.id === id && pagina ? { ...a, contexto: pagina.contexto, criado_em: pagina.criado_em, atualizado_em: pagina.atualizado_em, salva: true } : a));
  }, []);

  /** Grava o texto da página `p` no servidor. Falhou: o rascunho fica no aparelho. */
  const gravar = useCallback(
    async (p: Atual, valor: string, saindo: boolean) => {
      setStatus("salvando");
      const r = await chamarServidor(() => salvarPagina({ id: p.id, texto: valor, caminho: p.caminho, ancora: p.ancora, saindo, rascunhoDe: null }));
      if (!r.ok) return setStatus("offline");
      if (!r.valor.ok) return setStatus("erro");
      apagarRascunho(p.id);
      aplicar(p.id, r.valor.pagina, r.valor.copia);
      setStatus("salvo");
    },
    [aplicar],
  );

  /** Troca a página aberta: descarrega a atual (e remove a esvaziada) antes. */
  const ir = useCallback(
    async (proxima: Atual) => {
      const a = atualRef.current;
      await salvador.current?.descarregar();
      if (a && a.salva && a.texto.trim() === "") await gravar(a, "", true);
      salvador.current = criarSalvador((v) => gravar(proxima, v, false), 1000);
      setAtual(proxima);
      setStatus("");
      requestAnimationFrame(() => texto.current?.focus());
    },
    [gravar],
  );

  // Abertura (e cada novo pedido de abrir numa página): sobe rascunhos guardados e carrega o caderno.
  useEffect(() => {
    let vivo = true;
    (async () => {
      for (const r of lerRascunhos()) {
        const c = await chamarServidor(() => salvarPagina({ id: r.id, texto: r.texto, caminho: r.caminho, ancora: r.ancora, saindo: false, rascunhoDe: r.conhecidaEm ?? EPOCA }));
        if (c.ok && c.valor.ok) apagarRascunho(r.id);
      }
      const l = await chamarServidor(() => listarPaginas());
      if (!vivo) return;
      const lista = l.ok ? l.valor : [];
      if (!l.ok) setStatus("offline");
      setPaginas(lista);
      const escolhida = (alvo.id && lista.find((p) => p.id === alvo.id)) || lista.at(-1);
      await ir(escolhida ? deServidor(escolhida) : novaEmBranco());
    })();
    return () => {
      vivo = false;
    };
  }, [alvo, ir, novaEmBranco]);

  const fechar = useCallback(async () => {
    const a = atualRef.current;
    await salvador.current?.descarregar();
    if (a && a.salva && a.texto.trim() === "") await gravar(a, "", true);
    aoFechar();
  }, [aoFechar, gravar]);

  useEffect(() => {
    registrar(fechar);
    return () => registrar(null);
  }, [registrar, fechar]);

  // Esc fecha; sair da aba (ou o celular bloquear) grava o pendente na hora.
  useEffect(() => {
    const tecla = (e: KeyboardEvent) => e.key === "Escape" && fechar();
    const visivel = () => document.visibilityState === "hidden" && salvador.current?.descarregar();
    window.addEventListener("keydown", tecla);
    document.addEventListener("visibilitychange", visivel);
    return () => {
      window.removeEventListener("keydown", tecla);
      document.removeEventListener("visibilitychange", visivel);
    };
  }, [fechar]);

  // No celular, com o teclado aberto, o painel cabe na parte visível da tela.
  useEffect(() => {
    const vv = window.visualViewport;
    if (!vv) return;
    const medir = () => setAltura(vv.height);
    medir();
    vv.addEventListener("resize", medir);
    return () => vv.removeEventListener("resize", medir);
  }, []);

  const escrever = (valor: string) => {
    if (!atual) return;
    setAtual({ ...atual, texto: valor });
    guardarRascunho({ id: atual.id, texto: valor, caminho: atual.caminho, ancora: atual.ancora, conhecidaEm: atual.atualizado_em, em: Date.now() });
    salvador.current?.mudou(valor);
  };

  const indice = atual ? paginas.findIndex((p) => p.id === atual.id) : -1;
  const anterior = indice > 0 ? paginas[indice - 1] : indice === -1 ? paginas.at(-1) : undefined;
  const proxima = indice >= 0 ? paginas[indice + 1] : undefined;
  const vazia = !atual || atual.texto.trim() === "";
  const outroLugar = atual && naBiblioteca(caminho) && atual.contexto?.href.split("#")[0] !== caminho;

  const nova = () => !vazia && ir(novaEmBranco());
  const arrancar = async () => {
    if (!atual || !confirm("Arrancar esta página? Não dá para desfazer.")) return;
    const a = atual;
    salvador.current = null;
    apagarRascunho(a.id);
    if (a.salva) {
      const r = await chamarServidor(() => arrancarPagina(a.id));
      if (!r.ok || !r.valor.ok) return setStatus(r.ok ? "erro" : "offline");
    }
    const resto = paginas.filter((p) => p.id !== a.id);
    setPaginas(resto);
    atualRef.current = null;
    await ir(resto.at(-1) ? deServidor(resto.at(-1)!) : novaEmBranco());
  };
  const levarAoForum = async () => {
    if (!atual?.salva) return;
    await salvador.current?.descarregar();
    router.push(`/forum/novo?de=${atual.id}`);
    aoFechar();
  };

  return (
    <>
      <div aria-hidden className="fixed inset-0 z-40 bg-noite/60 md:hidden" onClick={fechar} />
      <section
        role="dialog"
        aria-label="Caderno"
        style={altura ? { maxHeight: `${Math.round(altura * 0.92)}px` } : undefined}
        className="fixed inset-x-0 bottom-0 z-50 flex h-[60dvh] flex-col p-2 md:inset-x-auto md:top-0 md:right-0 md:h-dvh md:w-[420px] md:p-4"
      >
        <div className="pergaminho flex min-h-0 flex-1 flex-col px-5 pt-4 pb-3">
          <header className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="font-titulo text-[0.75rem] tracking-[0.18em] text-[#7a3b1d] uppercase">{atual ? quando(atual.criado_em) : "Abrindo o caderno…"}</p>
              {atual?.contexto && (
                <p className="truncate text-sm text-[#5a3a20]">
                  escrita em: <Link href={atual.contexto.href} className="underline underline-offset-2">{atual.contexto.titulo}</Link>
                </p>
              )}
            </div>
            <button type="button" onClick={fechar} aria-label="Fechar caderno" className="-mt-1 px-1 text-xl leading-none text-[#5a3a20] hover:text-[#27180e]">
              ×
            </button>
          </header>

          {outroLugar && !vazia && (
            <button type="button" onClick={nova} className="mt-2 self-start text-left text-sm text-[#7a3b1d] italic underline-offset-2 hover:underline">
              Você está lendo outra coisa. Começar uma página aqui?
            </button>
          )}

          <label htmlFor="caderno-texto" className="sr-only">Texto da página</label>
          <textarea
            id="caderno-texto"
            ref={texto}
            value={atual?.texto ?? ""}
            onChange={(e) => escrever(e.target.value)}
            disabled={!atual}
            maxLength={LIMITE_PAGINA}
            placeholder="Escreva o que vier…"
            className="caderno-pauta mt-3 min-h-0 flex-1 resize-none bg-transparent font-leitura text-[#27180e] outline-none"
          />

          <footer className="mt-2 space-y-2 border-t border-[#b08d57]/60 pt-2 text-sm text-[#5a3a20]">
            <div className="flex items-center justify-between gap-2">
              <button type="button" disabled={!anterior} onClick={() => anterior && ir(deServidor(anterior))} className="disabled:opacity-30">‹ anterior</button>
              <button type="button" disabled={vazia} onClick={nova} className="font-titulo tracking-[0.08em] text-[#27180e] disabled:opacity-40">Nova página</button>
              <button type="button" disabled={!proxima} onClick={() => proxima && ir(deServidor(proxima))} className="disabled:opacity-30">próxima ›</button>
            </div>
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
              <button type="button" onClick={levarAoForum} disabled={!atual?.salva || vazia} className="underline-offset-2 hover:underline disabled:opacity-40">Levar ao Fórum</button>
              <button type="button" onClick={arrancar} disabled={!atual} className="underline-offset-2 hover:underline disabled:opacity-40">Arrancar página</button>
              <Link href="/selo/caderno" onClick={fechar} className="underline-offset-2 hover:underline">Todas as páginas</Link>
              <span role="status" className="ml-auto text-xs italic">
                {status === "salvando" ? "salvando…" : status === "salvo" ? "salvo" : status === "offline" ? "sem conexão — guardado neste aparelho" : status === "erro" ? "não consegui salvar" : ""}
              </span>
            </div>
          </footer>
        </div>
      </section>
    </>
  );
}
