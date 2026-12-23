import Link from "next/link";
import type { ReactNode } from "react";
import { ProvaItem } from "@/components/caminho/ProvaItem";
import { EtapaItem } from "@/components/estudos/EtapaItem";
import { IconeSeta } from "@/components/nav/icones";
import { BotaoLink } from "@/components/ui/Botao";
import type { Prova } from "@/lib/caminho/portas";
import type { Modulo } from "@/lib/estudos/consultas";
import { etapasDe, mostrarEtapa, type Acervo, type EstudoDaPessoa } from "@/lib/estudos/etapas";

/** Uma missão: o nome e quanto já foi. Tocando, as submissões aparecem embaixo. */
function Missao({ titulo, feitas, total, novo, aberta, children }: { titulo: string; feitas: number; total: number; novo?: boolean; aberta: boolean; children: ReactNode }) {
  return (
    <details name="missoes" open={aberta} className="group border-b border-bronze/20 last:border-0">
      <summary className="flex min-h-12 cursor-pointer list-none items-center gap-2.5 py-2 [&::-webkit-details-marker]:hidden">
        <span className="shrink-0 text-ouro transition-transform duration-300 group-open:rotate-90"><IconeSeta /></span>
        <span className="flex min-w-0 flex-1 items-center gap-2 font-titulo text-[1.02rem] leading-snug text-ouro"><span className="min-w-0 wrap-anywhere">{titulo}</span>{novo && <span className="bolinha"><span className="sr-only">Novo</span></span>}</span>
        <span className="shrink-0 text-sm text-cinza">{feitas} de {total}</span>
      </summary>
      <div className="pb-2">{children}</div>
    </details>
  );
}

type Props = { porta: { nome: string; provas: Prova[]; feitas: string[]; pesar: boolean } | null; estudos: EstudoDaPessoa<Modulo>[]; novos: Set<string>; acervo: Acervo };
const CABEM = 3;

/** O que o caminho pede agora: os estudos da Escola e as provas da porta. */
export function Missoes({ porta, estudos, novos, acervo }: Props) {
  if (!porta && estudos.length === 0) return <p className="font-leitura text-lg text-pergaminho/95">As sete portas foram atravessadas e os estudos estão em dia. <Link href="/biblioteca" className="text-ouro underline-offset-4 hover:underline">Abrir a Biblioteca</Link></p>;
  return (
    <>
      <h3 className="font-titulo text-[1.1rem] text-ouro">Suas missões</h3>
      <p className="mt-0.5 font-leitura text-[1.05rem] text-pergaminho/85 italic">Cumpra uma parte hoje. Já é um passo até o Cristo que vive em você.</p>
      <div className="mt-2">
        {estudos.slice(0, CABEM).map(({ estudo, feitas, total }, i) => {
          const pagina = `/caminho/estudo/${estudo.id}`;
          return (
            <Missao key={estudo.id} titulo={estudo.titulo} feitas={feitas.length} total={total} novo={novos.has(estudo.id)} aberta={i === 0}>
              <ul>
                {etapasDe(estudo).map((e) => {
                  const { texto, onde } = estudo.etapas.length ? mostrarEtapa(e, acervo) : { texto: "Abra o estudo e vá até o fim.", onde: null };
                  return <EtapaItem key={e.id} estudo={estudo.id} etapa={e.id} texto={texto} onde={onde} feita={feitas.includes(e.id)} />;
                })}
              </ul>
              <Link href={pagina} className="ml-10 inline-block py-1.5 text-sm text-ouro underline-offset-4 hover:underline">Abrir o estudo</Link>
            </Missao>
          );
        })}
        {porta && (
          <Missao titulo={`Provas da porta: ${porta.nome}`} feitas={porta.provas.filter((p) => porta.feitas.includes(p.id)).length} total={porta.provas.length} aberta={estudos.length === 0}>
            <ul>{porta.provas.map((p) => <ProvaItem key={p.id} prova={p} feita={porta.feitas.includes(p.id)} />)}</ul>
            {porta.pesar && <BotaoLink href="/caminho/pesagem" className="my-2 w-full">Atravessar a porta</BotaoLink>}
          </Missao>
        )}
      </div>
      {estudos.length > CABEM && <Link href="/caminho" className="mt-2 inline-block py-1.5 text-sm text-ouro underline-offset-4 hover:underline">Ver os {estudos.length} estudos</Link>}
    </>
  );
}
