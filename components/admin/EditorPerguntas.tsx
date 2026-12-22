"use client";

import { useEffect, useMemo, useRef, useState, useTransition } from "react";
import { RitoPerguntas } from "@/components/rito/RitoPerguntas";
import { Botao } from "@/components/ui/Botao";
import { Erro } from "@/components/ui/Campo";
import { salvarPerguntas } from "@/lib/admin/perguntas";
import { CAPITULOS } from "@/lib/desperto/capitulos";
import { esquemaPerguntas, MAX_OPCOES, MAX_PERGUNTAS, MIN_OPCOES, PERGUNTAS_PADRAO, type Pergunta } from "@/lib/desperto/perguntas";
import { capitulosPossiveis } from "@/lib/desperto/pontuar";

type Opcao = { id: number; texto: string; capitulos: number[] };
type Rascunho = { id: number; texto: string; opcoes: Opcao[] };

let serie = 0;
const novoId = () => ++serie;
const paraRascunho = (ps: Pergunta[]): Rascunho[] => ps.map((p) => ({ id: novoId(), texto: p.texto, opcoes: p.opcoes.map((o) => ({ id: novoId(), ...o })) }));
const paraPerguntas = (rs: Rascunho[]): Pergunta[] => rs.map((r) => ({ texto: r.texto, opcoes: r.opcoes.map(({ texto, capitulos }) => ({ texto, capitulos })) }));
const mover = <T,>(l: T[], de: number, para: number) => {
  const n = [...l];
  n.splice(para, 0, ...n.splice(de, 1));
  return n;
};
const lista = new Intl.ListFormat("pt-BR", { type: "conjunction" });
const campo = "mt-1 w-full rounded-lg border border-bronze/40 bg-carvao/70 px-3 py-2 text-pergaminho focus:border-ouro";
const mini = "rounded border border-bronze/40 px-3 py-1.5 text-sm text-pergaminho/90 hover:border-ouro/70 hover:text-ouro disabled:opacity-40";

/** Edita as perguntas do rito: nada vale até "Publicar". Avisa, sem impedir, quando um capítulo fica impossível. */
export function EditorPerguntas({ iniciais }: { iniciais: Pergunta[] }) {
  const [rascunho, setRascunho] = useState(() => paraRascunho(iniciais));
  const [publicadas, setPublicadas] = useState(() => JSON.stringify(iniciais));
  const [erro, setErro] = useState<string>();
  const [feito, setFeito] = useState(false);
  const [previa, setPrevia] = useState<Pergunta[]>();
  const [pendente, iniciar] = useTransition();

  const perguntas = useMemo(() => paraPerguntas(rascunho), [rascunho]);
  const mudou = JSON.stringify(perguntas) !== publicadas;
  const impossiveis = useMemo(() => {
    const p = capitulosPossiveis(perguntas) as number[];
    return CAPITULOS.filter((c) => !p.includes(c.n)).map((c) => c.nome);
  }, [perguntas]);

  useEffect(() => {
    if (!mudou) return;
    const segurar = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", segurar);
    return () => window.removeEventListener("beforeunload", segurar);
  }, [mudou]);

  function mexer(f: (r: Rascunho[]) => Rascunho[]) {
    setErro(undefined);
    setFeito(false);
    setRascunho(f);
  }
  const naPergunta = (id: number, f: (p: Rascunho) => Rascunho) => mexer((r) => r.map((p) => (p.id === id ? f(p) : p)));
  const naOpcao = (id: number, oid: number, f: (o: Opcao) => Opcao) => naPergunta(id, (p) => ({ ...p, opcoes: p.opcoes.map((o) => (o.id === oid ? f(o) : o)) }));

  /** As perguntas prontas para publicar ou mostrar; se algo falta, diz o quê. */
  function conferir(): Pergunta[] | null {
    const r = esquemaPerguntas.safeParse(perguntas);
    setErro(r.success ? undefined : (r.error.issues[0]?.message ?? "Confira as perguntas."));
    return r.success ? r.data : null;
  }

  function publicar() {
    const prontas = conferir();
    if (!prontas) return;
    iniciar(async () => {
      try {
        const r = await salvarPerguntas(prontas);
        if (!r.ok) return setErro(r.erro);
        setRascunho(paraRascunho(prontas));
        setPublicadas(JSON.stringify(prontas));
        setFeito(true);
      } catch {
        setErro("Não consegui salvar agora. Tente de novo.");
      }
    });
  }

  return (
    <div className="space-y-6">
      <p className="font-leitura text-lg text-pergaminho/95">
        São as perguntas que cada pessoa responde ao entrar. Cada resposta leva a um ou dois capítulos do despertar, e o mais apontado vira o ponto de partida dela. Quem já é membro não muda de capítulo.
      </p>

      <ol className="space-y-6">
        {rascunho.map((p, i) => (
          <li key={p.id}>
            <fieldset className="vidro p-5" disabled={pendente}>
              <legend className="sr-only">Pergunta {i + 1}</legend>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p aria-hidden className="font-titulo text-ouro">Pergunta {i + 1}</p>
                <div className="flex gap-2">
                  <button type="button" className={mini} disabled={i === 0} aria-label={`Subir a pergunta ${i + 1}`} onClick={() => mexer((r) => mover(r, i, i - 1))}>↑</button>
                  <button type="button" className={mini} disabled={i === rascunho.length - 1} aria-label={`Descer a pergunta ${i + 1}`} onClick={() => mexer((r) => mover(r, i, i + 1))}>↓</button>
                  <button type="button" className={mini} disabled={rascunho.length === 1} onClick={() => mexer((r) => r.filter((x) => x.id !== p.id))}>Remover pergunta</button>
                </div>
              </div>
              <label className="mt-3 block text-sm text-ouro">
                Texto da pergunta
                <input className={campo} value={p.texto} maxLength={160} onChange={(e) => naPergunta(p.id, (x) => ({ ...x, texto: e.target.value }))} />
              </label>
              <ul className="mt-5 space-y-4">
                {p.opcoes.map((o, j) => (
                  <li key={o.id} className="border-t border-bronze/25 pt-4">
                    <label className="block text-sm text-ouro">
                      Resposta {j + 1}
                      <input className={campo} value={o.texto} maxLength={120} onChange={(e) => naOpcao(p.id, o.id, (x) => ({ ...x, texto: e.target.value }))} />
                    </label>
                    <div className="mt-3 grid gap-3 sm:grid-cols-[1fr_1fr_auto] sm:items-end">
                      <label className="block text-sm text-cinza">
                        Leva ao capítulo
                        <select className={campo} value={o.capitulos[0]} onChange={(e) => naOpcao(p.id, o.id, (x) => ({ ...x, capitulos: [Number(e.target.value), ...x.capitulos.slice(1)].filter((c, k, a) => a.indexOf(c) === k) }))}>
                          {CAPITULOS.map((c) => <option key={c.n} value={c.n}>{c.n}. {c.nome}</option>)}
                        </select>
                      </label>
                      <label className="block text-sm text-cinza">
                        E também (opcional)
                        <select className={campo} value={o.capitulos[1] ?? ""} onChange={(e) => naOpcao(p.id, o.id, (x) => ({ ...x, capitulos: e.target.value ? [x.capitulos[0]!, Number(e.target.value)] : [x.capitulos[0]!] }))}>
                          <option value="">Nenhum outro</option>
                          {CAPITULOS.filter((c) => c.n !== o.capitulos[0]).map((c) => <option key={c.n} value={c.n}>{c.n}. {c.nome}</option>)}
                        </select>
                      </label>
                      <button type="button" className={`${mini} py-2.5`} disabled={p.opcoes.length <= MIN_OPCOES} aria-label={`Remover a resposta ${j + 1} da pergunta ${i + 1}`} onClick={() => naPergunta(p.id, (x) => ({ ...x, opcoes: x.opcoes.filter((y) => y.id !== o.id) }))}>Remover</button>
                    </div>
                  </li>
                ))}
              </ul>
              {p.opcoes.length < MAX_OPCOES && (
                <button type="button" className={`${mini} mt-4`} onClick={() => naPergunta(p.id, (x) => ({ ...x, opcoes: [...x.opcoes, { id: novoId(), texto: "", capitulos: [1] }] }))}>
                  Adicionar resposta
                </button>
              )}
            </fieldset>
          </li>
        ))}
      </ol>

      <div className="flex flex-wrap gap-3">
        {rascunho.length < MAX_PERGUNTAS && (
          <Botao type="button" variante="sutil" disabled={pendente} onClick={() => mexer((r) => [...r, { id: novoId(), texto: "", opcoes: [1, 2].map((c) => ({ id: novoId(), texto: "", capitulos: [c] })) }])}>
            Adicionar pergunta
          </Botao>
        )}
        <Botao type="button" variante="sutil" disabled={pendente} onClick={() => mexer(() => paraRascunho(PERGUNTAS_PADRAO))}>
          Trazer as três originais
        </Botao>
      </div>

      {impossiveis.length > 0 && (
        <p role="status" className="border-l-2 border-ouro pl-3 text-pergaminho">
          Do jeito que está, nenhuma combinação de respostas leva a {lista.format(impossiveis.map((n) => `“${n}”`))}. Para incluir, aponte alguma resposta para lá.
        </p>
      )}
      <Erro>{erro}</Erro>
      <div className="flex flex-wrap items-center gap-3 border-t border-bronze/25 pt-6">
        <Botao type="button" disabled={pendente || !mudou} onClick={publicar}>{pendente ? "Publicando…" : "Publicar"}</Botao>
        <Botao type="button" variante="sutil" disabled={pendente} onClick={() => setPrevia(conferir() ?? undefined)}>Ver como fica</Botao>
        <p role="status" className="text-sm text-cinza">{feito && !mudou ? "Publicado. Já vale para quem entrar agora." : mudou ? "Há mudanças não publicadas." : ""}</p>
      </div>

      {previa && <Previa perguntas={previa} aoFechar={() => setPrevia(undefined)} />}
    </div>
  );
}

/** As perguntas como a pessoa vê no rito, por cima da página. Não grava nada. */
function Previa({ perguntas, aoFechar }: { perguntas: Pergunta[]; aoFechar: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    ref.current?.showModal();
  }, []);
  return (
    <dialog ref={ref} onClose={aoFechar} aria-label="Prévia das perguntas" className="fixed inset-0 m-0 h-dvh max-h-none w-screen max-w-none bg-noite px-5 py-16 text-pergaminho">
      <div className="mx-auto flex min-h-full max-w-xl flex-col justify-center">
        <RitoPerguntas perguntas={perguntas} previa={aoFechar} />
      </div>
      <button type="button" onClick={aoFechar} className={`${mini} fixed top-[max(1rem,env(safe-area-inset-top))] left-4`}>Fechar a prévia</button>
    </dialog>
  );
}
