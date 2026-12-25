import { MoonPhase } from "astronomy-engine";
import Link from "next/link";
import { DiscoDoMes } from "@/components/templo/DiscoDoMes";
import { OutrosPortais } from "@/components/templo/Estande";
import { exigirMembro } from "@/lib/sessao";
import { dataEmSaoPaulo } from "@/lib/templo/dia";
import { lerMes, mesEsoterico, mesVizinho } from "@/lib/templo/mes";

export const metadata = { title: "Calendário Esotérico" };

export default async function Calendario({ searchParams }: { searchParams: Promise<{ mes?: string | string[] }> }) {
  await exigirMembro();
  const { mes: pedido } = await searchParams;
  const agora = new Date();
  const hoje = dataEmSaoPaulo(agora);
  const { ano, mes } = lerMes(typeof pedido === "string" ? pedido : undefined, agora);
  const deHoje = ano === hoje.ano && mes === hoje.mes;

  return (
    <div className="space-y-12">
      <DiscoDoMes key={`${ano}-${mes}`} mes={mesEsoterico(ano, mes, agora)} hoje={deHoje ? hoje.dia : null} anterior={mesVizinho(ano, mes, -1, agora)} seguinte={mesVizinho(ano, mes, 1, agora)} />

      <section aria-labelledby="tradicao" className="vidro p-6">
        <h2 id="tradicao" className="font-titulo text-[1.25rem] text-ouro">A tradição dos regentes</h2>
        <div className="mt-3 space-y-3 font-leitura text-[1.18rem] leading-relaxed text-pergaminho/95">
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

      <OutrosPortais aqui="/templo/calendario" angulo={MoonPhase(agora)} dia={hoje.dia} />
      <p className="text-center"><Link href="/templo" className="text-ouro underline-offset-4 hover:underline">Voltar ao Templo</Link></p>
    </div>
  );
}
