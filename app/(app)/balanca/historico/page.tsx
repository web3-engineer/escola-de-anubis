import Link from "next/link";
import { DateTime } from "luxon";
import { ApagarPesagem } from "@/components/balanca/ApagarPesagem";
import { Prato } from "@/components/balanca/Prato";
import { Painel } from "@/components/ui/Painel";
import { listarDeclaracoes } from "@/lib/balanca/declaracoes";
import { listarPesagens } from "@/lib/balanca/consultas";
import { textoDaBalanca } from "@/lib/balanca/inclinacao";
import { pesos, resumoPorDeclaracao } from "@/lib/balanca/resumo";
import { diaLocal } from "@/lib/ritual/dia";
import { exigirMembro } from "@/lib/sessao";

export const metadata = { title: "Pesagens anteriores" };

const DIAS = 90;
const dia = (iso: string) => DateTime.fromISO(iso).setLocale("pt-BR").toFormat("d 'de' LLLL 'de' yyyy");

/** Dia anterior ao de hoje no fuso em que a pesagem foi feita (a mesma regra do RLS que deixa apagar). */
function ehDeDiaAnterior(p: { dia: string; fuso_iana: string }, agora: Date): boolean {
  try {
    return p.dia < diaLocal(agora, p.fuso_iana);
  } catch {
    return false;
  }
}

export default async function HistoricoPage() {
  const s = await exigirMembro();
  const pesagens = await listarPesagens(s.supabase, DIAS);
  const declaracoes = listarDeclaracoes();
  const resumo = resumoPorDeclaracao(pesagens);
  const agora = new Date();
  return (
    <div className="mx-auto max-w-2xl space-y-10">
      <header className="text-center">
        <p className="font-titulo text-[0.78rem] tracking-[0.22em] text-brasa">A BALANÇA</p>
        <h1 className="mt-1 font-titulo text-[1.6rem] text-ouro">Pesagens anteriores</h1>
        <p className="mt-2 text-sm text-cinza">Os últimos {DIAS} dias.</p>
      </header>

      {pesagens.length === 0 ? (
        <p className="text-center font-leitura text-lg text-cinza italic">Nenhuma pesagem ainda. A balança espera o seu coração.</p>
      ) : (
        <>
          <section aria-labelledby="por-dia" className="space-y-5">
            <h2 id="por-dia" className="font-titulo text-[1.15rem] tracking-[0.05em] text-ouro">Dia a dia</h2>
            <ul className="space-y-5">
              {pesagens.map((p) => (
                <li key={p.id}>
                  <Painel as="article" className="flex flex-wrap items-start gap-5">
                    <div className="w-28 shrink-0 text-center">
                      <Prato pesos={pesos(p.respostas)} className="h-auto w-full" />
                      <p className="mt-1 text-xs text-cinza">{textoDaBalanca(pesos(p.respostas))}</p>
                    </div>
                    <div className="min-w-0 flex-1">
                      <h3 className="font-titulo text-lg text-ouro">{dia(p.dia)}</h3>
                      {p.respostas.some((r) => r.linha) ? (
                        <ul className="mt-2 space-y-2">
                          {p.respostas.filter((r) => r.linha).map((r) => (
                            <li key={r.n} className="font-leitura text-lg wrap-anywhere text-pergaminho/95">
                              <span className="block text-sm text-cinza">{declaracoes[r.n - 1]?.texto}</span>
                              {r.linha}
                            </li>
                          ))}
                        </ul>
                      ) : (
                        <p className="mt-2 text-sm text-cinza">Sem linhas escritas neste dia.</p>
                      )}
                      {ehDeDiaAnterior(p, agora) && (
                        <p className="mt-3">
                          <ApagarPesagem id={p.id} dia={dia(p.dia)} />
                        </p>
                      )}
                    </div>
                  </Painel>
                </li>
              ))}
            </ul>
          </section>

          <section aria-labelledby="por-declaracao">
            <h2 id="por-declaracao" className="mb-3 font-titulo text-[1.15rem] tracking-[0.05em] text-ouro">Por declaração</h2>
            <ul className="divide-y divide-bronze/20 border-y border-bronze/20">
              {resumo.map((r) => (
                <li key={r.n} className="flex flex-wrap items-baseline justify-between gap-x-4 py-3">
                  <span className="font-leitura text-lg text-pergaminho/95">{declaracoes[r.n - 1]?.texto}</span>
                  <span className="text-sm text-cinza">pesou {r.pesou} de {r.vezes} {r.vezes === 1 ? "vez" : "vezes"}</span>
                </li>
              ))}
            </ul>
          </section>
        </>
      )}
      <p className="text-center"><Link href="/balanca" className="font-titulo text-sm text-ouro underline-offset-4 hover:underline">Voltar à balança</Link></p>
    </div>
  );
}
