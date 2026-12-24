"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { DateTime } from "luxon";
import { useCallback, useEffect, useRef, useState } from "react";
import { lerProgresso } from "@/lib/biblioteca/preferencias";
import { arrancarPagina, listarPaginas, salvarPagina } from "@/lib/caderno/acoes";
import { ancoraDoHash } from "@/lib/caderno/ancora";
import { marcaDeConflito } from "@/lib/caderno/gravacao";
import { apagarRascunho, apagarRascunhoSe, guardarRascunho, lerRascunhos } from "@/lib/caderno/rascunho";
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
  const hash = ancoraDoHash(window.location.hash);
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

type Props = { dono: string; alvo: { id: string | null; pedido: number }; aoFechar: () => void; registrar: (fechar: (() => Promise<void>) | null) => void };

export function PainelCaderno({ dono, alvo, aoFechar, registrar }: Props) {
  const caminho = usePathname();
  const router = useRouter();
  const [paginas, setPaginas] = useState<PaginaCaderno[]>([]);
  const [atual, setAtual] = useState<Atual | null>(null);
  const [status, setStatus] = useState<Status>("");
  const [tela, setTela] = useState<{ altura: number; baixo: number } | null>(null);
  // Por página: a versão do banco que este aparelho conhece, e se a última gravação falhou (sem rede).
  const conhecida = useRef<Record<string, string>>({});
  const falhou = useRef<Record<string, boolean>>({});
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

  /**
   * Grava o texto da página `p` no servidor. Falhou: o rascunho fica no aparelho e a próxima gravação vai com a
   * versão conhecida — se a página mudou noutro aparelho, o servidor guarda este texto como cópia e o painel passa a ela.
   */
  const gravar = useCallback(
    async function gravarPagina(p: Atual, valor: string, saindo: boolean): Promise<void> {
      setStatus("salvando");
      const rascunhoDe = marcaDeConflito({ salva: p.id in conhecida.current, falhou: !!falhou.current[p.id], conhecida: conhecida.current[p.id] ?? null });
      const r = await chamarServidor(() => salvarPagina({ id: p.id, texto: valor, caminho: p.caminho, ancora: p.ancora, saindo, rascunhoDe }));
      if (!r.ok || !r.valor.ok) {
        falhou.current[p.id] = true;
        return setStatus(r.ok ? "erro" : "offline");
      }
      falhou.current[p.id] = false;
      const { pagina, copia } = r.valor;
      if (pagina) conhecida.current[p.id] = pagina.atualizado_em;
      else delete conhecida.current[p.id];
      apagarRascunhoSe(p.id, valor);
      aplicar(p.id, pagina, copia);
      if (copia) {
        // O texto deste aparelho virou cópia: seguir escrevendo nela, não na versão do outro aparelho.
        const daCopia = deServidor(copia);
        conhecida.current[copia.id] = copia.atualizado_em;
        salvador.current = criarSalvador((v) => gravarPagina(daCopia, v, false), 1000);
        setAtual(daCopia);
      }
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
      if (proxima.salva && proxima.atualizado_em) conhecida.current[proxima.id] = proxima.atualizado_em;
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
      for (const r of lerRascunhos(dono)) {
        // O rascunho da página aberta já segue pela gravação automática.
        if (r.id === atualRef.current?.id) continue;
        const c = await chamarServidor(() => salvarPagina({ id: r.id, texto: r.texto, caminho: r.caminho, ancora: r.ancora, saindo: false, rascunhoDe: r.conhecidaEm ?? EPOCA }));
        if (c.ok && c.valor.ok) apagarRascunhoSe(r.id, r.texto);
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
  }, [alvo, dono, ir, novaEmBranco]);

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

  // No celular, o teclado encolhe só a área visível (iOS, Chrome): o painel sobe junto e cabe acima dele.
  useEffect(() => {
    const vv = window.visualViewport;
    if (!vv) return;
    const celular = window.matchMedia("(max-width: 767px)");
    const medir = () =>
      setTela(celular.matches ? { altura: vv.height, baixo: Math.max(0, window.innerHeight - vv.height - vv.offsetTop) } : null);
    medir();
    vv.addEventListener("resize", medir);
    vv.addEventListener("scroll", medir);
    celular.addEventListener("change", medir);
    return () => {
      vv.removeEventListener("resize", medir);
      vv.removeEventListener("scroll", medir);
      celular.removeEventListener("change", medir);
    };
  }, []);

  const escrever = (valor: string) => {
    if (!atual) return;
    setAtual((a) => a && { ...a, texto: valor });
    guardarRascunho({ id: atual.id, dono, texto: valor, caminho: atual.caminho, ancora: atual.ancora, conhecidaEm: atual.atualizado_em, em: Date.now() });
    salvador.current?.mudou(valor);
  };

  const indice = atual ? paginas.findIndex((p) => p.id === atual.id) : -1;
  const anterior = indice > 0 ? paginas[indice - 1] : indice === -1 ? paginas.at(-1) : undefined;
  const proxima = indice >= 0 ? paginas[indice + 1] : undefined;
  const vazia = !atual || atual.texto.trim() === "";
  const outroLugar = atual && naBiblioteca(caminho) && atual.contexto?.href.split("#")[0] !== caminho;

  // Teclado aberto no celular (a área visível encolheu bem mais que a barra do navegador): painel enxuto, sobra espaço para escrever.
  const teclado = Boolean(tela && tela.baixo > 80);
  const textoStatus =
    status === "salvando" ? "salvando…" : status === "salvo" ? "salvo" : status === "offline" ? "sem conexão — guardado neste aparelho" : status === "erro" ? "não consegui salvar" : "";

  const nova = () => !vazia && ir(novaEmBranco());
  const arrancar = async () => {
    if (!atual || !confirm("Arrancar esta página? Não dá para desfazer.")) return;
    const a = atual;
    // Primeiro para a gravação automática (e espera a que já ia), senão ela recriaria a página arrancada.
    await salvador.current?.cancelar();
    if (a.salva || a.id in conhecida.current) {
      const r = await chamarServidor(() => arrancarPagina(a.id));
      if (!r.ok || !r.valor.ok) {
        salvador.current = criarSalvador((v) => gravar(a, v, false), 1000);
        return setStatus(r.ok ? "erro" : "offline");
      }
    }
    salvador.current = null;
    apagarRascunho(a.id);
    delete conhecida.current[a.id];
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
        style={tela ? { maxHeight: `${Math.round(tela.altura * 0.92)}px`, bottom: `${tela.baixo}px` } : undefined}
        className={`fixed inset-x-0 bottom-0 z-50 flex h-[60dvh] flex-col md:inset-x-auto md:top-0 md:right-0 md:h-dvh md:w-[420px] md:p-4 ${teclado ? "p-1" : "p-2 pb-[max(0.5rem,env(safe-area-inset-bottom))]"}`}
      >
        <div className={`pergaminho flex min-h-0 flex-1 flex-col md:px-5 md:pt-4 md:pb-3 ${teclado ? "px-4 pt-2 pb-2" : "px-5 pt-4 pb-3"}`}>
          <header className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="font-titulo text-[0.75rem] tracking-[0.18em] text-[#7a3b1d] uppercase">{atual ? quando(atual.criado_em) : "Abrindo o caderno…"}
                {teclado && textoStatus && <span className="ml-2 font-sans text-xs tracking-normal normal-case italic">· {textoStatus}</span>}
              </p>
              {atual?.contexto && (
                <p className="truncate text-sm text-[#5a3a20]">
                  escrita em: <Link href={atual.contexto.href} className="underline underline-offset-2">{atual.contexto.titulo}</Link>
                </p>
              )}
            </div>
            <button type="button" onClick={fechar} aria-label="Fechar caderno" className="-mt-2 -mr-2 flex h-10 w-10 shrink-0 items-center justify-center text-2xl leading-none text-[#5a3a20] hover:text-[#27180e]">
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
            className={`caderno-pauta min-h-0 ${teclado ? "mt-1" : "mt-3"} flex-1 resize-none bg-transparent font-leitura text-[#27180e] outline-none`}
          />

          <footer className="mt-1 border-t border-[#b08d57]/60 pt-2 text-sm text-[#5a3a20]">
            <div className="flex items-center justify-between gap-2">
              <button type="button" disabled={!anterior} onClick={() => anterior && ir(deServidor(anterior))} className="py-2 disabled:opacity-30">‹ anterior</button>
              <button type="button" disabled={vazia} onClick={nova} className="py-2 font-titulo tracking-[0.08em] text-[#27180e] disabled:opacity-40">Nova página</button>
              <button type="button" disabled={!proxima} onClick={() => proxima && ir(deServidor(proxima))} className="py-2 disabled:opacity-30">próxima ›</button>
            </div>
            <div className={`flex-wrap items-center gap-x-4 md:flex ${teclado ? "hidden" : "flex"}`}>
              <button type="button" onClick={levarAoForum} disabled={!atual?.salva || vazia} className="py-1.5 underline-offset-2 hover:underline disabled:opacity-40">Publicar no meu perfil</button>
              <button type="button" onClick={arrancar} disabled={!atual} className="py-1.5 underline-offset-2 hover:underline disabled:opacity-40">Arrancar página</button>
              <Link href="/selo/caderno" onClick={fechar} className="py-1.5 underline-offset-2 hover:underline">Todas as páginas</Link>
              <span role="status" className="ml-auto text-xs italic">
                {textoStatus}
              </span>
            </div>
          </footer>
        </div>
      </section>
    </>
  );
}
