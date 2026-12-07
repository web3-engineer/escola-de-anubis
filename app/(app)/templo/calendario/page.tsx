import Link from "next/link";
import { comoTexto } from "@/components/templo/Hoje";
import { IconeFase } from "@/components/templo/IconeFase";
import { TopoPagina } from "@/components/ui/TopoPagina";
import { NOME_FASE } from "@/lib/astro/luaDoDia";
import { dataPorExtenso, diaDaSemana, momentoPorExtenso, proximasFases, semana } from "@/lib/templo/dia";
import { exigirMembro } from "@/lib/sessao";

export const metadata = { title: "Calendário Esotérico" };

export default async function Calendario() {
  await exigirMembro();
  const agora = new Date();
  const dias = semana(agora);
  const fases = proximasFases(agora, 30);

  return (
    <div className="space-y-10">
      <TopoPagina titulo="Calendário Esotérico" subtitulo="Os regentes dos dias e o ciclo da Lua." />

      <section aria-labelledby="semana">
        <h2 id="semana" className="font-titulo text-[1.15rem] tracking-[0.08em] text-ouro">Os próximos sete dias</h2>
        <ol className="mt-3 space-y-3">
          {dias.map((d, i) => (
            <li
              key={d.data.toISOString()}
              aria-current={i === 0 ? "date" : undefined}
              className={`vidro flex items-center gap-4 px-4 py-3.5 ${i === 0 ? "border-ouro/70!" : ""}`}
            >
              <span aria-hidden className="w-9 shrink-0 text-center font-leitura text-[2rem] leading-none text-ouro">{comoTexto(d.regente.simbolo)}</span>
              <span className="min-w-0 flex-1">
                <span className="flex flex-wrap items-baseline gap-x-2">
                  <span className="font-titulo text-[0.95rem] text-pergaminho first-letter:uppercase">{diaDaSemana(d.data)}, {dataPorExtenso(d.data)}</span>
                  {i === 0 && <span className="font-titulo text-[0.7rem] tracking-[0.2em] text-ouro uppercase">hoje</span>}
                </span>
                <span className="block font-leitura text-[1.05rem] text-pergaminho/90">
                  {d.regente.nome} · arcanjo <span className="text-ouro italic">{d.regente.arcanjo}</span>
                </span>
                <span className="block font-leitura text-[0.98rem] text-cinza italic">{d.regente.palavras}</span>
              </span>
              <span className="flex w-16 shrink-0 flex-col items-center gap-1 text-center">
                <IconeFase fase={d.fase} tamanho={22} className="text-ouro" />
                <span className="font-leitura text-[0.85rem] leading-tight text-cinza">{NOME_FASE[d.fase]}</span>
              </span>
            </li>
          ))}
        </ol>
      </section>

      <section aria-labelledby="lua30">
        <h2 id="lua30" className="font-titulo text-[1.15rem] tracking-[0.08em] text-ouro">A Lua nos próximos 30 dias</h2>
        <ul className="mt-3 divide-y divide-bronze/25 border-y border-bronze/25">
          {fases.map((f) => (
            <li key={f.quando.toISOString()} className="flex items-center gap-4 py-3">
              <IconeFase fase={f.fase} tamanho={24} className="shrink-0 text-ouro" />
              <span className="font-titulo text-[0.95rem] text-pergaminho">{NOME_FASE[f.fase]}</span>
              <span className="ml-auto text-right font-leitura text-[1rem] text-cinza first-letter:uppercase">{momentoPorExtenso(f.quando)}</span>
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="tradicao" className="vidro p-6">
        <h2 id="tradicao" className="font-titulo text-[0.85rem] tracking-[0.22em] text-brasa uppercase">A tradição dos regentes</h2>
        <div className="mt-3 space-y-3 font-leitura text-[1.12rem] leading-relaxed text-pergaminho/95">
          <p>
            Desde a Antiguidade, cada dia da semana é consagrado a um dos sete astros visíveis a olho nu. A sequência vem da ordem
            caldeia dos planetas, do mais lento ao mais rápido, e ainda está nos nomes dos dias em muitas línguas.
          </p>
          <p>
            O Heptameron, atribuído a Pedro de Abano, associa a cada dia um arcanjo: Miguel ao domingo, Gabriel à segunda, Samael à
            terça, Rafael à quarta, Sachiel (também chamado Tzadkiel) à quinta, Anael à sexta e Cassiel ao sábado. É um calendário
            para contemplação e estudo: um convite a observar o tom de cada dia.
          </p>
        </div>
      </section>

      <Link href="/templo" className="inline-block text-sm text-ouro underline-offset-4 hover:underline">
        ← Voltar ao Templo
      </Link>
    </div>
  );
}
