"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { DateTime } from "luxon";
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { IconeSeta } from "@/components/nav/icones";
import { lerProgresso } from "@/lib/biblioteca/preferencias";
import { arrancarPagina, listarNotas, salvarPagina } from "@/lib/caderno/acoes";
import { ancoraDoHash } from "@/lib/caderno/ancora";
import { marcaDeConflito } from "@/lib/caderno/gravacao";
import { filtrosDe, lugarDaNota, organizarNotas, type Filtro } from "@/lib/caderno/organizar";
import { previaDaPagina } from "@/lib/caderno/previa";
import { apagarRascunho, apagarRascunhoSe, guardarRascunho, lerRascunhos } from "@/lib/caderno/rascunho";
import { criarSalvador } from "@/lib/caderno/salvador";
import { LIMITE_CARTA, LIMITE_PAGINA, tiragemDaNota, type ContextoPagina, type PaginaCaderno } from "@/lib/caderno/tipos";
import { anotarTiragem } from "@/lib/ritual/acoes";
import { chamarServidor } from "@/lib/ritual/chamar";
import type { Alvo } from "./CadernoProvider";
import { FiltroNotas } from "./FiltroNotas";

/**
 * A nota aberta. `salva` = já existe no banco. Nota nova guarda onde nasceu (caminho e âncora) e fica no alto da lista até
 * ser fechada, para o campo não trocar de lugar enquanto a pessoa escreve.
 */
type Atual = { id: string; texto: string; contexto: ContextoPagina | null; criado_em: string | null; atualizado_em: string | null; caminho: string | null; ancora: string | null; salva: boolean; nova: boolean };
type Status = "" | "salvando" | "salvo" | "offline" | "erro";

const CAPITULO = /^\/biblioteca\/textos\/([a-z0-9-]+)\/(\d+)$/;
const EPOCA = new Date(0).toISOString();
const AVISO: Record<Status, string> = { "": "", salvando: "salvando…", salvo: "salvo", offline: "sem conexão: guardado neste aparelho", erro: "não consegui salvar" };

/** Âncora de onde o membro está: a do endereço ou, lendo um capítulo, o parágrafo visível que o leitor guardou. */
function ancoraAtual(caminho: string): string | null {
  const hash = ancoraDoHash(window.location.hash);
  if (hash) return hash;
  const m = CAPITULO.exec(caminho);
  if (!m) return null;
  const p = lerProgresso(m[1]!);
  return p && p.cap === Number(m[2]) ? p.ancora : null;
}
const emBranco = (ancora?: string): Atual => {
  const c = window.location.pathname;
  return { id: crypto.randomUUID(), texto: "", contexto: null, criado_em: null, atualizado_em: null, caminho: c, ancora: ancora ?? ancoraAtual(c), salva: false, nova: true };
};
const deServidor = (p: PaginaCaderno): Atual => ({ ...p, caminho: null, ancora: null, salva: true, nova: false });
const dia = (iso: string) => {
  const d = DateTime.fromISO(iso).setLocale("pt-BR");
  return d.toFormat(d.year === DateTime.now().year ? "d 'de' LLLL" : "d 'de' LLL 'de' yyyy");
};

/** Grava no lugar certo: a nota de uma carta mora na tiragem; as outras, nas páginas do caderno. */
async function guardar(p: Pick<Atual, "id" | "caminho" | "ancora">, texto: string, saindo: boolean, rascunhoDe: string | null) {
  const tiragem = tiragemDaNota(p.id);
  if (!tiragem) return chamarServidor(() => salvarPagina({ id: p.id, texto, caminho: p.caminho, ancora: p.ancora, saindo, rascunhoDe }));
  const r = await chamarServidor(() => anotarTiragem(tiragem, texto));
  return r.ok && r.valor.ok ? ({ ok: true, valor: { ok: true, pagina: null, copia: undefined } } as const) : r.ok ? ({ ok: true, valor: { ok: false } } as const) : r;
}

type Props = { dono: string; publica: boolean; alvo: Alvo; aoFechar: () => void; registrar: (fechar: (() => Promise<void>) | null) => void };

export function PainelCaderno({ dono, publica, alvo, aoFechar, registrar }: Props) {
  const caminho = usePathname();
  const router = useRouter();
  const [notas, setNotas] = useState<PaginaCaderno[] | null>(null);
  const [atual, setAtual] = useState<Atual | null>(null);
  const [status, setStatus] = useState<Status>("");
  const [filtro, setFiltro] = useState<Filtro>("tudo");
  const [busca, setBusca] = useState("");
  /** Só as notas de um trecho do livro (veio do lápis daquele trecho). */
  const [endereco, setEndereco] = useState<string | null>(null);
  const [tela, setTela] = useState<{ altura: number; baixo: number } | null>(null);
  // Por página: a versão do banco que este aparelho conhece, e se a última gravação falhou (sem rede).
  const conhecida = useRef<Record<string, string>>({});
  const falhou = useRef<Record<string, boolean>>({});
  const mudou = useRef(false);
  const atualRef = useRef<Atual | null>(null);
  const salvador = useRef<ReturnType<typeof criarSalvador> | null>(null);
  const aberta = useRef<HTMLDivElement>(null);
  useEffect(() => {
    atualRef.current = atual;
  }, [atual]);

  /** Aplica no estado o que o servidor devolveu (nota gravada, removida ou cópia nova). */
  const aplicar = useCallback((id: string, pagina: PaginaCaderno | null, copia?: PaginaCaderno) => {
    setNotas((ns) => [...(ns ?? []).filter((n) => n.id !== id), ...(pagina ? [pagina] : []), ...(copia ? [copia] : [])]);
    setAtual((a) => (a && a.id === id && pagina ? { ...a, contexto: pagina.contexto, criado_em: pagina.criado_em, atualizado_em: pagina.atualizado_em, salva: true } : a));
  }, []);

  /**
   * Grava o texto da nota `p`. Falhou: o rascunho fica no aparelho e a próxima gravação vai com a versão conhecida — se a
   * página mudou noutro aparelho, o servidor guarda este texto como cópia e o painel passa a ela.
   */
  const gravar = useCallback(
    async function gravarNota(p: Atual, valor: string, saindo: boolean): Promise<void> {
      setStatus("salvando");
      const rascunhoDe = marcaDeConflito({ salva: p.id in conhecida.current, falhou: !!falhou.current[p.id], conhecida: conhecida.current[p.id] ?? null });
      const r = await guardar(p, valor, saindo, rascunhoDe);
      if (!r.ok || !r.valor.ok) {
        falhou.current[p.id] = true;
        return setStatus(r.ok ? "erro" : "offline");
      }
      falhou.current[p.id] = false;
      mudou.current = true;
      const { copia } = r.valor;
      const daCarta = tiragemDaNota(p.id) && valor.trim() ? { id: p.id, texto: valor, contexto: p.contexto, criado_em: p.criado_em!, atualizado_em: new Date().toISOString() } : null;
      const pagina = r.valor.pagina ?? daCarta;
      if (pagina) conhecida.current[p.id] = pagina.atualizado_em;
      else delete conhecida.current[p.id];
      apagarRascunhoSe(p.id, valor);
      aplicar(p.id, pagina, copia);
      if (copia) {
        // O texto deste aparelho virou cópia: seguir escrevendo nela, não na versão do outro aparelho.
        const daCopia = { ...deServidor(copia), nova: true };
        conhecida.current[copia.id] = copia.atualizado_em;
        salvador.current = criarSalvador((v) => gravarNota(daCopia, v, false), 1000);
        setAtual(daCopia);
      }
      setStatus("salvo");
    },
    [aplicar],
  );

  /** Abre outra nota (ou nenhuma): descarrega a atual antes, e remove a que ficou vazia. */
  const ir = useCallback(
    async (proxima: Atual | null) => {
      const a = atualRef.current;
      await salvador.current?.descarregar();
      if (a && a.salva && a.texto.trim() === "") await gravar(a, "", true);
      if (proxima?.salva && proxima.atualizado_em) conhecida.current[proxima.id] = proxima.atualizado_em;
      salvador.current = proxima && criarSalvador((v) => gravar(proxima, v, false), 1000);
      atualRef.current = proxima;
      setAtual(proxima);
      setStatus("");
      if (!proxima) return;
      requestAnimationFrame(() => {
        // Para ler, o teclado não precisa subir; para escrever uma nova, sim.
        if (proxima.nova) aberta.current?.querySelector("textarea")?.focus({ preventScroll: true });
        aberta.current?.scrollIntoView({ block: "start", behavior: "smooth" });
      });
    },
    [gravar],
  );

  // Abertura (e cada novo pedido): sobe rascunhos guardados, carrega as notas e abre no lugar pedido.
  useEffect(() => {
    let vivo = true;
    (async () => {
      for (const r of lerRascunhos(dono)) {
        // O rascunho da nota aberta já segue pela gravação automática.
        if (r.id === atualRef.current?.id) continue;
        const c = await guardar(r, r.texto, false, r.conhecidaEm ?? EPOCA);
        if (c.ok && c.valor.ok) apagarRascunhoSe(r.id, r.texto);
      }
      const l = await chamarServidor(() => listarNotas());
      if (!vivo) return;
      const lista = l.ok ? l.valor : [];
      setNotas(lista);
      setFiltro("tudo");
      setBusca("");
      const doTrecho = alvo.ancora ? `${window.location.pathname}#${alvo.ancora}` : null;
      const nele = doTrecho ? lista.filter((n) => n.contexto?.href === doTrecho) : [];
      setEndereco(nele.length > 1 ? doTrecho : null);
      const pedida = alvo.id ? lista.find((n) => n.id === alvo.id) : doTrecho ? (nele.length === 1 ? nele[0] : undefined) : lista.length === 1 ? lista[0] : undefined;
      const escrever = alvo.id === "nova" || (doTrecho && nele.length === 0) || lista.length === 0;
      await ir(pedida ? deServidor(pedida) : escrever ? emBranco(alvo.ancora) : null);
      if (!l.ok) setStatus("offline");
    })();
    return () => {
      vivo = false;
    };
  }, [alvo, dono, ir]);

  const fechar = useCallback(async () => {
    const a = atualRef.current;
    await salvador.current?.descarregar();
    if (a && a.salva && a.texto.trim() === "") await gravar(a, "", true);
    aoFechar();
    // As marcas no livro e as listas de notas da página acompanham o que foi escrito.
    if (mudou.current) router.refresh();
  }, [aoFechar, gravar, router]);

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
    const medir = () => setTela(celular.matches ? { altura: vv.height, baixo: Math.max(0, window.innerHeight - vv.height - vv.offsetTop) } : null);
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
  const apagar = async () => {
    if (!atual || !confirm("Apagar esta nota? Não dá para desfazer.")) return;
    const a = atual;
    // Primeiro para a gravação automática (e espera a que já ia), senão ela recriaria a nota apagada.
    await salvador.current?.cancelar();
    if (a.salva || a.id in conhecida.current) {
      const tiragem = tiragemDaNota(a.id);
      const r = await chamarServidor(() => (tiragem ? anotarTiragem(tiragem, "") : arrancarPagina(a.id)));
      if (!r.ok || !r.valor.ok) {
        salvador.current = criarSalvador((v) => gravar(a, v, false), 1000);
        return setStatus(r.ok ? "erro" : "offline");
      }
      mudou.current = true;
    }
    salvador.current = null;
    apagarRascunho(a.id);
    delete conhecida.current[a.id];
    setNotas((ns) => (ns ?? []).filter((n) => n.id !== a.id));
    atualRef.current = null;
    await ir(null);
  };
  const levarAoForum = async () => {
    if (!atual?.salva) return;
    await salvador.current?.descarregar();
    router.push(`/forum/novo?de=${atual.id}`);
    aoFechar();
  };

  // Teclado aberto no celular (a área visível encolheu bem mais que a barra do navegador): só a nota aberta fica na tela.
  const teclado = Boolean(tela && tela.baixo > 80);
  const todas = (notas ?? []).filter((n) => !(atual?.nova && n.id === atual.id));
  const grupos = organizarNotas(todas, { filtro, busca, caminho, endereco, manter: atual?.id });
  const editor = atual && (
    <Editor nota={atual} status={AVISO[status]} aoEscrever={escrever} aoApagar={apagar} aoPublicar={!publica || tiragemDaNota(atual.id) ? undefined : levarAoForum} aoSair={() => window.matchMedia("(max-width: 767px)").matches && void fechar()} />
  );

  return (
    <>
      <div aria-hidden className="fixed inset-0 z-40 bg-noite/60 md:hidden" onClick={fechar} />
      <section
        role="dialog"
        aria-label="Caderno"
        style={tela ? { maxHeight: `${Math.round(tela.altura * (teclado ? 0.98 : 0.92))}px`, bottom: `${tela.baixo}px` } : undefined}
        className={`caderno-painel fixed inset-x-0 bottom-0 z-50 flex h-[82dvh] flex-col md:inset-x-auto md:top-0 md:right-0 md:h-dvh md:w-[440px] md:p-4 ${teclado ? "p-1" : "p-2 pb-[max(0.5rem,env(safe-area-inset-bottom))]"}`}
      >
        <div className="pergaminho caderno-folha flex min-h-0 flex-1 flex-col">
          <header className="flex items-center gap-3 border-b border-[#b08d57]/60 py-2 pr-2 pl-5">
            <h2 className="flex-1 font-titulo text-[1.2rem]">{endereco ? "Notas deste trecho" : "Caderno"}</h2>
            <button type="button" onClick={() => void ir(emBranco(endereco ? alvo.ancora : undefined))} disabled={notas === null || (atual?.nova && !atual.texto.trim())} className="botao-trecho h-9! px-4 text-[0.9rem]! disabled:opacity-40">Nova nota</button>
            <button type="button" onClick={fechar} aria-label="Fechar caderno" className="flex h-11 w-11 shrink-0 items-center justify-center text-2xl leading-none text-[#5a3a20] hover:text-[#27180e]">×</button>
          </header>
          <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 pb-5">
            {notas === null && <p role="status" className="py-6 font-leitura text-lg text-[#5a3a20] italic">Abrindo o caderno…</p>}
            {atual?.nova && (
              <div ref={aberta} className="nota-aberta scroll-mt-2 pt-3">
                <p className="text-sm text-[#5a3a20]">{atual.contexto ? `Nota em ${atual.contexto.titulo}` : /^\/biblioteca\/(v|textos)\/./.test(atual.caminho ?? "") ? "Nota ligada ao que você está lendo" : "Nota solta"}</p>
                {editor}
              </div>
            )}
            {!teclado && todas.length > 2 && !endereco && <FiltroNotas papel filtros={filtrosDe(todas)} filtro={filtro} aoFiltrar={setFiltro} busca={busca} aoBuscar={setBusca} />}
            {endereco && !teclado && <button type="button" onClick={() => setEndereco(null)} className="py-3 text-sm underline underline-offset-4">Ver o caderno inteiro</button>}
            {notas !== null && todas.length > 0 && grupos.length === 0 && <p role="status" className="py-4 font-leitura text-lg text-[#5a3a20] italic">Nenhuma nota com isso.</p>}
            {grupos.map((g) => (
              <section key={g.chave} hidden={teclado && !g.notas.some((n) => n.id === atual?.id)} className="pt-4">
                <h3 className={`font-titulo text-[1.05rem] ${teclado ? "hidden" : ""}`}>{g.nome}{g.aqui && <span className="font-leitura text-[0.95rem] font-normal text-[#5a3a20] italic"> (você está aqui)</span>}</h3>
                <ul>
                  {g.notas.map((n) => {
                    const abre = n.id === atual?.id;
                    return (
                      <li key={n.id} hidden={teclado && !abre} className="border-b border-[#b08d57]/45 last:border-0">
                        <div ref={abre ? aberta : undefined} className={abre ? "nota-aberta scroll-mt-2" : undefined}>
                          <button type="button" aria-expanded={abre} onClick={() => void ir(abre ? null : deServidor(n))} className="flex w-full items-center gap-3 py-3 text-left">
                            <span className="min-w-0 flex-1">
                              <span className="block text-sm text-[#5a3a20]">{[dia(n.criado_em), lugarDaNota(n.contexto)].filter(Boolean).join(", ")}</span>
                              {!abre && <span className="block truncate font-leitura text-[1.12rem]">{previaDaPagina(n.texto)}</span>}
                            </span>
                            <span aria-hidden className={`shrink-0 text-[#7a3b1d] transition-transform ${abre ? "-rotate-90" : "rotate-90"}`}><IconeSeta /></span>
                          </button>
                          {abre && editor}
                        </div>
                      </li>
                    );
                  })}
                </ul>
              </section>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}

/** A nota aberta, para ler e escrever: o campo cresce com o texto. */
function Editor({ nota, status, aoEscrever, aoApagar, aoPublicar, aoSair }: { nota: Atual; status: string; aoEscrever: (v: string) => void; aoApagar: () => void; aoPublicar?: () => void; aoSair: () => void }) {
  const campo = useRef<HTMLTextAreaElement>(null);
  useLayoutEffect(() => {
    const c = campo.current;
    if (!c || CSS.supports("field-sizing", "content")) return;
    c.style.height = "auto";
    c.style.height = `${c.scrollHeight}px`;
  }, [nota.texto]);
  const vazia = nota.texto.trim() === "";
  const acao = "py-2 underline-offset-4 hover:underline disabled:opacity-40";
  return (
    <div className="nota-corpo">
      <textarea
        ref={campo}
        value={nota.texto}
        onChange={(e) => aoEscrever(e.target.value)}
        maxLength={tiragemDaNota(nota.id) ? LIMITE_CARTA : LIMITE_PAGINA}
        aria-label="Texto da nota"
        placeholder="Escreva o que vier…"
        className="caderno-pauta block min-h-32 w-full resize-none bg-transparent font-leitura text-[#27180e] outline-none"
      />
      <div className="flex flex-wrap items-center gap-x-5 pb-2 text-[0.95rem] text-[#5a3a20]">
        {nota.contexto && <Link href={nota.contexto.href} onClick={aoSair} className={acao}>{nota.contexto.tipo === "carta" ? "Ver a carta" : "Ir à página"}</Link>}
        {aoPublicar && <button type="button" onClick={aoPublicar} disabled={!nota.salva || vazia} className={acao}>Publicar no feed</button>}
        <button type="button" onClick={aoApagar} className={acao}>Apagar</button>
        <span role="status" className="ml-auto text-sm italic">{status}</span>
      </div>
    </div>
  );
}
