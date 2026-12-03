"use client";

import Link from "next/link";
import { useRef, useState } from "react";
import { DateTime } from "luxon";
import { Botao } from "@/components/ui/Botao";
import { Erro } from "@/components/ui/Campo";
import { Painel } from "@/components/ui/Painel";
import { useDiaLocal } from "@/components/mesa/useDiaLocal";
import { gravarPesagem, type Pesagem, type Resposta } from "@/lib/balanca/acoes";
import type { Declaracao } from "@/lib/balanca/declaracoes";
import { textoDaBalanca } from "@/lib/balanca/inclinacao";
import { pesos } from "@/lib/balanca/resumo";
import { Prato } from "./Prato";

const LIMITE = 3;
/** Uma pesagem nova só abre 12 horas depois da anterior (regra de `pesagem_gravar`). */
const INTERVALO_MS = 12 * 3600 * 1000;
const ESGOTADO = "Anúbis já leu seu coração três vezes hoje.";
type Evento = { tipo: "texto"; t: string } | { tipo: "fim"; texto: string; restantes: number; recusou: boolean } | { tipo: "erro"; mensagem: string; restantes?: number };
type Edicao = { peso?: "leve" | "pesa"; linha?: string };

/** "3 de dezembro" a partir de "YYYY-MM-DD". */
export function diaPorExtenso(dia: string): string {
  return DateTime.fromISO(dia).setLocale("pt-BR").toFormat("d 'de' LLLL");
}

/**
 * A pesagem de hoje. O servidor entrega a última pesagem e os dois trios possíveis; o cliente decide, pelo fuso do
 * aparelho, se a última é de hoje (mostra e deixa corrigir) ou se começa a próxima em branco. Se a última é de outro
 * dia mas tem menos de 12 horas, o banco recusaria uma nova: mostra a hora em que a balança reabre.
 */
export function Balanca({
  ultima,
  ultimaCriadaEm,
  trioUltima,
  trioProxima,
}: {
  ultima: Pesagem | null;
  /** `criado_em` da última pesagem (ISO), para a regra das 12 horas. */
  ultimaCriadaEm: string | null;
  trioUltima: Declaracao[] | null;
  trioProxima: Declaracao[];
}) {
  const local = useDiaLocal();
  const [abertaEm] = useState(() => Date.now());
  const [salva, setSalva] = useState<Pesagem | null>(null);
  const [edicoes, setEdicoes] = useState<Record<number, Edicao>>({});
  const [leitura, setLeitura] = useState<string | null>(null);
  const [aviso, setAviso] = useState<string>();
  const [restantesStream, setRestantesStream] = useState<number | null>(null);
  const [erro, setErro] = useState<string>();
  const [ocupado, setOcupado] = useState(false);
  const enviando = useRef(false);

  if (!local) return <Painel><p className="text-center text-cinza" role="status">Preparando a balança…</p></Painel>;

  const deHoje = ultima && ultima.dia === local.hoje ? ultima : null;
  const atual = salva && salva.dia === local.hoje ? salva : deHoje;
  const trioAtual = (atual && trioDoSalvo(atual, [trioUltima, trioProxima])) || trioProxima;
  const restantes = restantesStream ?? (atual ? Math.max(0, LIMITE - atual.leituras_no_dia) : LIMITE);
  const esgotado = restantes === 0;

  const valor = (n: number): Edicao => ({
    peso: edicoes[n]?.peso ?? atual?.respostas.find((r) => r.n === n)?.peso,
    linha: edicoes[n]?.linha ?? atual?.respostas.find((r) => r.n === n)?.linha ?? "",
  });
  const completo = trioAtual.every((d) => valor(d.n).peso);
  const textoLeitura = leitura ?? atual?.leitura ?? null;
  const [a, b] = [trioAtual[0].n, trioAtual[trioAtual.length - 1].n];
  const reabre = !atual && ultimaCriadaEm ? Date.parse(ultimaCriadaEm) + INTERVALO_MS : null;

  if (reabre !== null && reabre > abertaEm) {
    return (
      <div className="mx-auto max-w-2xl space-y-8">
        <header className="text-center">
          <p className="font-titulo text-[0.78rem] tracking-[0.22em] text-brasa">A BALANÇA</p>
          <h1 className="mt-1 font-titulo text-[1.6rem] text-ouro">Pesagem de {diaPorExtenso(local.hoje)}</h1>
        </header>
        <Painel>
          <p role="status" className="text-center font-leitura text-xl text-pergaminho/95">
            A próxima pesagem abre às {DateTime.fromMillis(reabre, { zone: local.fuso }).toFormat("HH:mm")}.
          </p>
        </Painel>
        <p className="text-center"><Link href="/balanca/historico" className="font-titulo text-sm text-ouro underline-offset-4 hover:underline">Ver pesagens anteriores</Link></p>
      </div>
    );
  }

  async function lerStream(pesagemId: string) {
    const res = await fetch("/api/balanca/leitura", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ pesagemId }) });
    if (!res.ok || !res.body) {
      const j = (await res.json().catch(() => ({}))) as { erro?: string };
      throw new Error(j.erro ?? "Anúbis não respondeu agora.");
    }
    const leitor = res.body.pipeThrough(new TextDecoderStream()).getReader();
    let resto = "";
    let acumulado = "";
    for (;;) {
      const { value, done } = await leitor.read();
      if (done) break;
      resto += value;
      const linhas = resto.split("\n");
      resto = linhas.pop() ?? "";
      for (const linha of linhas.filter(Boolean)) {
        const ev = JSON.parse(linha) as Evento;
        if (ev.tipo === "texto") {
          acumulado += ev.t;
          setLeitura(acumulado);
        } else if (ev.tipo === "fim") {
          setLeitura(ev.texto);
          setRestantesStream(ev.restantes);
          if (ev.restantes === 0) setAviso(ESGOTADO);
        } else if (ev.tipo === "erro") {
          if (typeof ev.restantes === "number") setRestantesStream(ev.restantes);
          setLeitura(null);
          throw new Error(ev.mensagem);
        }
      }
    }
  }

  async function pesar() {
    if (!completo || enviando.current || !local) return;
    enviando.current = true;
    setOcupado(true);
    setErro(undefined);
    setAviso(undefined);
    try {
      const respostas: Resposta[] = trioAtual.map((d) => ({ n: d.n, peso: valor(d.n).peso!, linha: valor(d.n).linha?.trim() || null }));
      const r = await gravarPesagem(local.hoje, local.fuso, respostas);
      if (!r.ok) {
        setErro(r.erro);
        return;
      }
      setSalva(r.pesagem);
      setEdicoes({});
      setRestantesStream(null);
      setLeitura(null);
      if (r.pesagem.leituras_no_dia >= LIMITE) {
        setAviso(ESGOTADO);
        return;
      }
      await lerStream(r.pesagem.id);
    } catch (e) {
      setErro(e instanceof Error ? e.message : "Anúbis não respondeu agora.");
    } finally {
      enviando.current = false;
      setOcupado(false);
    }
  }

  return (
    <div className="mx-auto max-w-2xl space-y-8">
      <header className="text-center">
        <p className="font-titulo text-[0.78rem] tracking-[0.22em] text-brasa">A BALANÇA</p>
        <h1 className="mt-1 font-titulo text-[1.6rem] text-ouro">Pesagem de {diaPorExtenso(local.hoje)} · declarações {a} a {b}</h1>
      </header>

      <form onSubmit={(e) => { e.preventDefault(); void pesar(); }} className="space-y-6" aria-busy={ocupado}>
        {trioAtual.map((d) => {
          const v = valor(d.n);
          return (
            <Painel key={d.n} as="div">
              <fieldset className="min-w-0">
                <legend className="w-full">
                  <span className="block font-leitura text-lg text-cinza">{d.invocacao}</span>
                  <span className="mt-1 block font-leitura text-2xl text-pergaminho">{d.texto}</span>
                </legend>
                <div className="mt-4 flex gap-3">
                  {(["leve", "pesa"] as const).map((p) => (
                    <label key={p} className={`flex min-h-11 cursor-pointer items-center gap-2 border px-5 py-2 font-titulo text-[0.9rem] tracking-[0.08em] transition-colors has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-ouro ${v.peso === p ? "border-ouro/80 bg-sangue/35 text-ouro" : "border-bronze/50 text-pergaminho/95 hover:border-ouro/70"}`}>
                      <input type="radio" name={`peso-${d.n}`} value={p} checked={v.peso === p} onChange={() => setEdicoes((e) => ({ ...e, [d.n]: { ...e[d.n], peso: p } }))} className="sr-only" />
                      {p === "leve" ? "Leve" : "Pesa"}
                    </label>
                  ))}
                </div>
                <label className="mt-4 block text-sm text-cinza">
                  uma linha, se quiser
                  <input type="text" maxLength={280} value={v.linha ?? ""} onChange={(e) => setEdicoes((ed) => ({ ...ed, [d.n]: { ...ed[d.n], linha: e.target.value } }))} className="mt-1 w-full border-0 border-b border-bronze/60 bg-transparent px-0 py-2 font-leitura text-lg text-pergaminho focus:border-ouro focus:ring-0 focus:outline-none" />
                </label>
              </fieldset>
            </Painel>
          );
        })}
        <div className="text-center">
          <Botao type="submit" disabled={!completo || ocupado}>Pôr na balança</Botao>
        </div>
        <Erro>{erro}</Erro>
      </form>

      {atual && (
        <div className="text-center">
          <Prato pesos={pesos(atual.respostas)} className="mx-auto h-auto w-full max-w-xs" />
          <p className="mt-2 text-sm text-cinza">{textoDaBalanca(pesos(atual.respostas))}</p>
        </div>
      )}

      {(textoLeitura || ocupado) && (
        <section aria-label="Leitura de Anúbis" aria-live="polite" className="vidro p-6">
          <p className="font-titulo text-[0.78rem] tracking-[0.22em] text-brasa">ANÚBIS</p>
          {textoLeitura ? <p className="mt-2 font-leitura text-xl whitespace-pre-line text-pergaminho/95">{textoLeitura}</p> : <p className="mt-2 text-cinza" role="status">Anúbis está lendo…</p>}
        </section>
      )}
      {(aviso || (esgotado && atual)) && <p role="status" className="text-center text-sm text-cinza">{aviso ?? ESGOTADO}</p>}

      <p className="text-center"><Link href="/balanca/historico" className="font-titulo text-sm text-ouro underline-offset-4 hover:underline">Ver pesagens anteriores</Link></p>
    </div>
  );
}

/** O trio da pesagem salva: o que tem as mesmas declarações das respostas. */
function trioDoSalvo(p: Pesagem, trios: (Declaracao[] | null)[]): Declaracao[] | null {
  const n0 = p.respostas[0]?.n;
  return trios.find((t) => t?.[0]?.n === n0) ?? null;
}
